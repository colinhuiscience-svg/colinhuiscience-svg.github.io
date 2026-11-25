import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Concierge provider fallback", () => {
  it("uses the built-in fallback when Hugging Face rejects the configured model", async () => {
    vi.stubEnv("AI_PROVIDER", "hybrid");
    vi.stubEnv("HF_TOKEN", "test-token");
    vi.stubEnv("MANUS_API_URL", "https://manus.example");
    vi.stubEnv("MANUS_API_KEY", "test-key");

    const request = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "model_not_supported" } }), { status: 400 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        choices: [{ message: { content: '{"valid":true,"normalizedFocus":"solar energy systems","reason":"A legitimate research area."}' } }],
      }), { status: 200 }));
    vi.stubGlobal("fetch", request);

    const { evaluateFocus } = await import("./ai");
    await expect(evaluateFocus("solar energy systems")).resolves.toMatchObject({
      valid: true,
      normalizedFocus: "solar energy systems",
    });
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).toBe("https://manus.example/v1/chat/completions");
  });
});
