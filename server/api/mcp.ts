import { promises as fs } from "node:fs";
import { resolve } from "node:path";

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
  const scopedSpace = (query.space as string) || "";
  const scopedPath = (query.path as string) || "";

  // GET handler for status, discovery & instructions
  if (method === "GET") {
    setResponseHeaders(event, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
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
    let q = queryCollection(event, "docs").select(
      "title",
      "description",
      "path",
    );
    if (scopedPath) {
      q = q.where("path", "=", scopedPath);
    } else if (scopedSpace) {
      q = q.where("path", "LIKE", `/${scopedSpace}%`);
    }
    const pages = await q.all();
    const authorized = pages.filter((p) =>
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
    const docPath = "/" + uri.replace(/^workspace-docs:\/\//, "");

    if (!isPathAuthorized(docPath, currentUser.groups)) {
      return err(
        -32001,
        `Доступ к ресурсу "${docPath}" ограничен политикой безопасности.`,
      );
    }

    const page = await queryCollection(event, "docs").path(docPath).first();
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
        description: scopedPath
          ? `List subpages related to ${scopedPath}. Filtered by security policies.`
          : scopedSpace
            ? `List accessible pages in space "${scopedSpace}". Filtered by Keycloak roles.`
            : "List accessible pages in the workspace knowledge base. Filtered by security roles.",
        inputSchema: {
          type: "object",
          properties: {
            dir: {
              type: "string",
              description: "Filter by directory prefix (optional)",
            },
            space: {
              type: "string",
              description: "Filter by space ID (optional)",
            },
          },
        },
      },
      {
        name: "get-page",
        description:
          "Get the full structured content of a page by its path. Access is verified against security policies.",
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
        description: scopedPath
          ? `Search within document ${scopedPath} and linked articles.`
          : scopedSpace
            ? `Search within space "${scopedSpace}" with role-based access filtering.`
            : "Hybrid search across the knowledge base with role-based access filtering.",
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Search query in natural language",
            },
            space: {
              type: "string",
              description: "Space ID to restrict search within (optional)",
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
      let queryCol = queryCollection(event, "docs").select(
        "title",
        "description",
        "path",
        "status",
        "review_before",
        "superseded_by",
        "updated",
      );

      const targetSpace = args.space || scopedSpace;
      const targetDir = args.dir;

      if (targetSpace) {
        queryCol = queryCol.where("path", "LIKE", `/${targetSpace}%`);
      } else if (targetDir) {
        queryCol = queryCol.where("path", "LIKE", `%/${targetDir}/%`);
      } else if (scopedPath) {
        queryCol = queryCol.where("path", "LIKE", `${scopedPath}%`);
      }

      const rawPages = await queryCol.all();
      const authorizedPages = rawPages.filter((page) =>
        isPathAuthorized(page.path, currentUser.groups),
      );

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

      const page = await queryCollection(event, "docs")
        .path(targetPath)
        .first();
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
      let queryCol = queryCollection(event, "docs").select(
        "title",
        "description",
        "path",
        "status",
        "review_before",
        "superseded_by",
        "updated",
      );

      const targetSpace = args.space || scopedSpace;
      if (targetSpace) {
        queryCol = queryCol.where("path", "LIKE", `/${targetSpace}%`);
      } else if (scopedPath) {
        queryCol = queryCol.where("path", "LIKE", `${scopedPath}%`);
      }

      const allPages = await queryCol.all();
      const authorized = allPages.filter((p) =>
        isPathAuthorized(p.path, currentUser.groups),
      );

      const words = q.split(/\s+/).filter(Boolean);
      const matched = authorized
        .filter((p) => {
          const text =
            `${p.title || ""} ${p.description || ""} ${p.path}`.toLowerCase();
          return words.some((w) => text.includes(w));
        })
        .slice(0, 10);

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
      const backlinks = await getAuthorizedBacklinks(
        event,
        targetPath,
        currentUser.groups,
      );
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
