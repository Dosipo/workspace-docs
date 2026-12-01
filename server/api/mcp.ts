import { promises as fs } from "node:fs";
import { resolve } from "node:path";
import { describeScope, inScope, normalizePath, parseScope, type McpScope } from "../../lib/mcp-scope";

export default defineEventHandler(async (event) => {
  const method = getMethod(event);

  // Handle CORS preflight
  if (method === "OPTIONS") {
    setResponseHeaders(event, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, x-user-groups, x-api-key, accept",
    });
    return null;
  }

  const query = getQuery(event);
  const parsedScope = parseScope(query);
  const scopeError = "error" in parsedScope ? parsedScope.error : null;
  const scope: McpScope = "error" in parsedScope ? { kind: "all" } : parsedScope;
  const scopedSpace = scope.kind === "space" ? scope.id : "";
  const scopedPath = scope.kind === "path" ? scope.path : "";
  const pageInScope = (path: string | undefined) =>
    Boolean(path) && !/\/\./.test(path!) && inScope(path!, scope);
  const outOfScope = (path: string) =>
    `Документ "${path}" вне области этого подключения: ${describeScope(scope)}.`;

  // GET handler for status, discovery & instructions
  if (method === "GET") {
    setResponseHeaders(event, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    if (scopeError) {
      setResponseStatus(event, 400);
      return { status: "error", error: scopeError };
    }
    return {
      status: "online",
      protocolVersion: "2024-11-05",
      server: scopedPath
        ? `workspace-docs-page:${scopedPath}`
        : scopedSpace
          ? `workspace-docs-space:${scopedSpace}`
          : "workspace-docs-mcp",
      scope: {
        space: scopedSpace || "all",
        path: scopedPath || "all",
        description: describeScope(scope),
      },
      transport: "http-jsonrpc",
      endpoint: "/api/mcp",
      capabilities: {
        tools: [
          "list-pages",
          "get-page",
          "search-knowledge",
          "get-backlinks",
          "suggest-edit",
          "get-user-context",
        ],
        resources: true,
      },
      instructions:
        "To connect in OpenCode or Claude Desktop, configure an HTTP MCP server pointing to this URL. Requests are checked against role-based authorization.",
    };
  }

  if (method !== "POST") {
    setResponseStatus(event, 405);
    return { error: "Method not allowed. Use POST for JSON-RPC 2.0 calls." };
  }

  setResponseHeaders(event, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  });

  const body = await readBody(event);
  const { jsonrpc, method: rpcMethod, params, id } = body || {};

  function ok(result: unknown) {
    return { jsonrpc: "2.0", id, result };
  }
  function err(code: number, message: string) {
    return { jsonrpc: "2.0", id, error: { code, message } };
  }

  if (scopeError) {
    return err(-32602, scopeError);
  }

  if (rpcMethod === "initialize") {
    const serverName = scopedPath
      ? `workspace-page:${scopedPath.replace(/^\//, "")}`
      : scopedSpace
        ? `workspace-space:${scopedSpace}`
        : "workspace-docs-mcp";

    return ok({
      protocolVersion: "2024-11-05",
      capabilities: {
        tools: {},
        resources: { subscribe: false, listChanged: false },
      },
      serverInfo: { name: serverName, version: "1.3.0" },
    });
  }

  if (rpcMethod === "notifications/initialized") {
    return ok({});
  }

  // Resolve current caller identity & Keycloak security context
  const currentUser = resolveUserFromEvent(event);

  // MCP Resources: list
  if (rpcMethod === "resources/list") {
    const allPages = await queryCollection(event, "docs").all();
    const filtered = allPages.filter((p) => pageInScope(p.path));
    const authorized = filtered.filter((p) =>
      isPathAuthorized(p.path, currentUser.groups),
    );

    return ok({
      resources: authorized.map((p) => ({
        uri: `workspace-docs://${p.path.replace(/^\//, "")}`,
        name: p.title || p.path,
        description: p.description || undefined,
        mimeType: "text/markdown",
      })),
    });
  }

  // MCP Resources: read
  if (rpcMethod === "resources/read") {
    const uri = String(params?.uri || "");
    const docPath = normalizePath(uri.replace(/^workspace-docs:\/\//, ""));

    if (!pageInScope(docPath)) {
      return err(-32001, outOfScope(docPath));
    }

    if (!isPathAuthorized(docPath, currentUser.groups)) {
      return err(
        -32001,
        `Доступ к ресурсу "${docPath}" ограничен политикой безопасности.`,
      );
    }

    const allPages = await queryCollection(event, "docs").all();
    const page = allPages.find((p) => p.path === docPath);
    if (!page) {
      return err(-32002, `Ресурс "${docPath}" не найден в базе знаний.`);
    }

    return ok({
      contents: [
        {
          uri,
          mimeType: "text/markdown",
          text: `# ${page.title}\n\n${page.description ? `> ${page.description}\n\n` : ""}${page.body ? JSON.stringify(page.body, null, 2) : ""}`,
        },
      ],
    });
  }

  if (rpcMethod === "tools/list") {
    const tools = [
      {
        name: "list-pages",
        description: `List accessible pages in ${describeScope(scope)}. Filtered by security roles.`,
        inputSchema: {
          type: "object",
          properties: {
            dir: {
              type: "string",
              description: "Filter by directory prefix (optional)",
            },
            space: {
              type: "string",
              description: "Narrow to a space ID from the catalog (optional, cannot widen the connection scope)",
            },
          },
        },
      },
      {
        name: "get-page",
        description: `Get the full structured content of a page by its path, within ${describeScope(scope)}. Access is verified against security policies.`,
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: scopedPath
                ? `Page path (defaults to "${scopedPath}")`
                : 'Page path, e.g. "/grr/stadii-i-etapy" or "/normativy/sp-47-13330-izyskaniya"',
            },
          },
          required: scopedPath ? [] : ["path"],
        },
      },
      {
        name: "search-knowledge",
        description: `Search ${describeScope(scope)} with role-based access filtering.`,
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Search query in natural language",
            },
            space: {
              type: "string",
              description: "Narrow to a space ID from the catalog (optional, cannot widen the connection scope)",
            },
          },
          required: ["query"],
        },
      },
      {
        name: "get-backlinks",
        description:
          "Get pages that reference/link to the specified document path.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Target document path",
            },
          },
          required: ["path"],
        },
      },
      {
        name: "suggest-edit",
        description:
          "Submit an erratum or suggested edit for a page to the knowledge curator.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description: "Document path to be updated",
            },
            reason: {
              type: "string",
              description: "Why this update or correction is needed",
            },
            proposedChanges: {
              type: "string",
              description: "Suggested replacement text or addition",
            },
          },
          required: ["path", "reason", "proposedChanges"],
        },
      },
      {
        name: "get-user-context",
        description:
          "Get caller authentication state and security groups for policy-aware answers.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ];

    return ok({ tools });
  }

  if (rpcMethod === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments ?? {};

    // Tool: get-user-context
    if (toolName === "get-user-context") {
      return ok({
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                authenticated:
                  !currentUser.devMode && currentUser.id !== "anonymous",
                name: currentUser.name,
                groups: currentUser.groups,
                scope: {
                  space: scopedSpace || "all",
                  path: scopedPath || "all",
                },
                note: "Answers must respect permissions of these groups.",
              },
              null,
              2,
            ),
          },
        ],
      });
    }

    // Tool: list-pages
    if (toolName === "list-pages") {
      const allDocs = await queryCollection(event, "docs").all();
      const narrow = args.space ? parseScope({ space: args.space }) : null;
      if (narrow && "error" in narrow) return err(-32602, narrow.error);
      const targetDir = args.dir ? normalizePath(String(args.dir)) : "";

      const filtered = allDocs.filter(
        (p) =>
          pageInScope(p.path) &&
          (!narrow || inScope(p.path, narrow)) &&
          (!targetDir || p.path === targetDir || p.path.startsWith(`${targetDir}/`)),
      );

      const authorizedPages = filtered
        .filter((page) => isPathAuthorized(page.path, currentUser.groups))
        .map((page: any) => ({
          title: page.title,
          description: page.description,
          path: page.path,
          type: page.meta?.type || page.type || undefined,
          template: page.meta?.template || page.template || undefined,
          status: page.status,
          review_before: page.review_before,
          superseded_by: page.superseded_by,
          updated: page.updated,
        }));

      return ok({
        content: [
          {
            type: "text",
            text: JSON.stringify(authorizedPages, null, 2),
          },
        ],
      });
    }

    // Tool: get-page
    if (toolName === "get-page") {
      const targetPath = args.path || scopedPath;
      if (!targetPath) {
        return err(-32602, "Missing required argument: path");
      }

      if (!pageInScope(targetPath)) {
        return ok({ content: [{ type: "text", text: outOfScope(targetPath) }], isError: true });
      }

      if (!isPathAuthorized(targetPath, currentUser.groups)) {
        return ok({
          content: [
            {
              type: "text",
              text: `Доступ к документу "${targetPath}" ограничен политикой безопасности Keycloak/OPA.`,
            },
          ],
          isError: true,
        });
      }

      const allDocs = await queryCollection(event, "docs").all();
      const page = allDocs.find((p) => p.path === targetPath);
      if (!page) {
        return ok({
          content: [{ type: "text", text: `Page not found: ${targetPath}` }],
          isError: true,
        });
      }

      return ok({
        content: [{ type: "text", text: JSON.stringify(page, null, 2) }],
      });
    }

    // Tool: search-knowledge
    if (toolName === "search-knowledge") {
      const q = (args.query || "").trim().toLowerCase();
      const allPages = await queryCollection(event, "docs").all();
      const narrow = args.space ? parseScope({ space: args.space }) : null;
      if (narrow && "error" in narrow) return err(-32602, narrow.error);

      const filtered = allPages.filter(
        (p) => pageInScope(p.path) && (!narrow || inScope(p.path, narrow)),
      );

      const authorized = filtered.filter((p) =>
        isPathAuthorized(p.path, currentUser.groups),
      );

      const words = q.split(/\s+/).filter(Boolean);
      const matched = authorized
        .filter((p) => {
          const text =
            `${p.title || ""} ${p.description || ""} ${p.path}`.toLowerCase();
          return words.some((w) => text.includes(w));
        })
        .slice(0, 10)
        .map((p: any) => ({
          title: p.title,
          description: p.description,
          path: p.path,
          type: p.meta?.type || p.type || undefined,
          template: p.meta?.template || p.template || undefined,
          status: p.status,
          review_before: p.review_before,
          superseded_by: p.superseded_by,
          updated: p.updated,
        }));

      return ok({
        content: [
          {
            type: "text",
            text: JSON.stringify(matched, null, 2),
          },
        ],
      });
    }

    // Tool: get-backlinks
    if (toolName === "get-backlinks") {
      const targetPath = args.path || scopedPath;
      if (!pageInScope(targetPath)) {
        return ok({ content: [{ type: "text", text: outOfScope(targetPath) }], isError: true });
      }
      const backlinks = (
        await getAuthorizedBacklinks(event, targetPath, currentUser.groups)
      ).filter((item) => pageInScope(item.path));
      return ok({
        content: [
          {
            type: "text",
            text: JSON.stringify(backlinks, null, 2),
          },
        ],
      });
    }

    // Tool: suggest-edit (AI Agent or User Edit Suggestion)
    if (toolName === "suggest-edit") {
      const targetPath = args.path || scopedPath;
      if (!pageInScope(targetPath)) {
        return ok({ content: [{ type: "text", text: outOfScope(targetPath) }], isError: true });
      }
      const suggestion = {
        id: `sug_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        author: currentUser.name,
        email: currentUser.email,
        path: targetPath,
        reason: args.reason,
        proposedChanges: args.proposedChanges,
        status: "pending_review",
      };

      try {
        const fileDir = resolve(process.cwd(), ".audit");
        await fs.mkdir(fileDir, { recursive: true });
        await fs.appendFile(
          resolve(fileDir, "suggestions.jsonl"),
          JSON.stringify(suggestion) + "\n",
          "utf-8",
        );
      } catch (err) {
        console.error("Failed to save suggestion:", err);
      }

      return ok({
        content: [
          {
            type: "text",
            text: `Предложение правки принято под номером ${suggestion.id}. Передано куратору знаний на проверку.`,
          },
        ],
      });
    }

    return err(-32601, `Unknown tool: ${toolName}`);
  }

  return err(-32601, `Unknown method: ${rpcMethod}`);
});
