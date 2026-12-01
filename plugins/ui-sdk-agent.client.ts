import { createAgent, registerTools } from "@ui-sdk/vue/agent";

export default defineNuxtPlugin(() => {
  const agent = createAgent();
  const unregister = registerTools(agent, {
    allow: (step) => !step.confirm,
  });

  if (import.meta.hot) import.meta.hot.dispose(unregister);

  return { provide: { uiAgent: agent } };
});
