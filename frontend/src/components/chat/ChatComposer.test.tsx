import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChatComposer } from "@/components/chat/ChatComposer";

describe("ChatComposer", () => {
  it("does not send when enter is used to confirm IME composition", async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);

    render(<ChatComposer onSend={onSend} />);

    const textarea = screen.getByPlaceholderText("给助手发消息，Enter 发送。");
    fireEvent.change(textarea, { target: { value: "nihao" } });
    fireEvent.compositionStart(textarea);
    fireEvent.keyDown(textarea, { key: "Enter", code: "Enter", charCode: 13 });

    await waitFor(() => {
      expect(onSend).not.toHaveBeenCalled();
    });
  });

  it("sends after composition ends and enter is pressed", async () => {
    const onSend = vi.fn().mockResolvedValue(undefined);

    render(<ChatComposer onSend={onSend} />);

    const textarea = screen.getByPlaceholderText("给助手发消息，Enter 发送。");
    fireEvent.change(textarea, { target: { value: "你好" } });
    fireEvent.compositionStart(textarea);
    fireEvent.compositionEnd(textarea);
    fireEvent.keyDown(textarea, { key: "Enter", code: "Enter", charCode: 13 });

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledWith("你好");
    });
  });
});
