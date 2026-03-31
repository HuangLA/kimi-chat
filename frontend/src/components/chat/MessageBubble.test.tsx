import { render, screen } from "@testing-library/react";
import { MessageBubble } from "@/components/chat/MessageBubble";

describe("MessageBubble", () => {
  it("renders user message content", () => {
    render(
      <MessageBubble
        message={{
          id: "1",
          role: "user",
          content: "你好，帮我规划一个项目。",
          created_at: new Date().toISOString(),
        }}
      />,
    );

    expect(screen.getByText("你好，帮我规划一个项目。")).toBeInTheDocument();
    expect(screen.getByText("You")).toBeInTheDocument();
  });

  it("keeps long user messages in a readable width range", () => {
    render(
      <MessageBubble
        message={{
          id: "user-wide",
          role: "user",
          content: "请把这个聊天气泡调整成适合阅读的宽度，不要再被挤压成一条窄列。",
          created_at: new Date().toISOString(),
        }}
      />,
    );

    const bubble = screen.getByText("请把这个聊天气泡调整成适合阅读的宽度，不要再被挤压成一条窄列。").parentElement;
    expect(bubble).not.toHaveClass("w-fit");
    expect(bubble).toHaveClass("max-w-[90%]");
  });

  it("shows a waiting state for streaming assistant drafts", () => {
    render(
      <MessageBubble
        message={{
          id: "__draft_assistant__",
          role: "assistant",
          content: "",
          created_at: new Date().toISOString(),
        }}
        streaming
      />,
    );

    expect(screen.getByText("正在组织回复...")).toBeInTheDocument();
    expect(screen.getByText("Assistant")).toBeInTheDocument();
  });
});
