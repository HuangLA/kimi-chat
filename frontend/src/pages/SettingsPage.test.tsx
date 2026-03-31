import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SettingsPage from "@/pages/SettingsPage";
import { useAuthStore } from "@/stores/authStore";
import { listProviderSettings, saveProviderMode } from "@/api/settings";

vi.mock("@/api/settings", () => ({
  listProviderSettings: vi.fn(),
  saveProviderMode: vi.fn(),
  removeProviderMode: vi.fn(),
}));

const mockedListProviderSettings = vi.mocked(listProviderSettings);
const mockedSaveProviderMode = vi.mocked(saveProviderMode);

async function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  let view: ReturnType<typeof render> | null = null;
  await act(async () => {
    view = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <SettingsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });

  return view;
}

describe("SettingsPage", () => {
  beforeEach(() => {
    useAuthStore.getState().setSession("token-settings", {
      id: "user-1",
      username: "Huang",
      created_at: new Date().toISOString(),
    });

    mockedListProviderSettings.mockResolvedValue([
      {
        provider: "kimi",
        title: "Kimi",
        description: "Kimi provider",
        configured: false,
        auth_modes: [
          {
            mode: "moonshot_api_key",
            label: "开放平台 API Key",
            description: "开放平台",
            kind: "api_key",
            requires_secret: true,
            placeholder: "sk-...",
            connected: false,
            available: false,
            configured_by_user: false,
            masked_secret: null,
            status_text: "尚未配置开放平台 API Key。",
            using_server_fallback: false,
          },
          {
            mode: "kimi_code_cli",
            label: "Kimi Code Key + CLI",
            description: "CLI 模式",
            kind: "local_cli",
            requires_secret: true,
            placeholder: "sk-kimi-...",
            connected: false,
            available: false,
            configured_by_user: false,
            masked_secret: null,
            status_text: "尚未配置 Kimi Code Key。",
            using_server_fallback: false,
          },
        ],
        models: [],
      },
    ]);
    mockedSaveProviderMode.mockResolvedValue({
      provider: "kimi",
      title: "Kimi",
      description: "Kimi provider",
      configured: true,
      auth_modes: [],
      models: [],
    });
  });

  afterEach(() => {
    useAuthStore.getState().clearSession();
    vi.clearAllMocks();
  });

  it("renders a secret input for kimi code cli mode", async () => {
    await renderPage();

    expect(await screen.findByLabelText("Kimi Code Key")).toBeInTheDocument();
  });

  it("saves the typed kimi code key for cli mode", async () => {
    await renderPage();

    const input = await screen.findByLabelText("Kimi Code Key");
    await act(async () => {
      fireEvent.change(input, { target: { value: "sk-kimi-123456" } });
      fireEvent.click(screen.getAllByRole("button", { name: "保存" })[1]);
    });

    await waitFor(() => {
      expect(mockedSaveProviderMode).toHaveBeenCalledWith("kimi", "kimi_code_cli", {
        api_key: "sk-kimi-123456",
      });
    });
  });

  it("shows which models each mode unlocks", async () => {
    await renderPage();

    expect(await screen.findByText("解锁模型：Kimi for Coding")).toBeInTheDocument();
    expect(screen.getByText("解锁模型：Kimi K2.5 / Kimi K2 / Kimi K2 Thinking")).toBeInTheDocument();
  });
});
