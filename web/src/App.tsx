import { useMemo, useState, type FormEvent } from "react"
import { useChat } from "@ai-sdk/react"
import { Send, Square, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

function App() {
  const { messages, sendMessage, setMessages, status, stop, error } = useChat()
  const [input, setInput] = useState("")
  const isStreaming = status === "submitted" || status === "streaming"

  const renderedMessages = useMemo(
    () =>
      messages.map((message) => ({
        ...message,
        text: message.parts
          .filter((part) => part.type === "text")
          .map((part) => part.text)
          .join(""),
      })),
    [messages],
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const text = input.trim()

    if (!text || isStreaming) {
      return
    }

    setInput("")
    await sendMessage({ text })
  }

  return (
    <main className="flex min-h-svh bg-muted/30 px-4 py-6 text-foreground sm:px-6">
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Card className="min-h-[calc(100svh-3rem)] gap-0 rounded-lg py-0 shadow-sm">
          <CardHeader className="grid-cols-[1fr_auto] items-center gap-3 border-b px-4 py-3 sm:px-5">
            <CardTitle className="text-lg">Streaming chat</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-md"
              onClick={() => setMessages([])}
              disabled={messages.length === 0 || isStreaming}
            >
              <Trash2 aria-hidden="true" />
              Clear chat
            </Button>
          </CardHeader>

          <CardContent className="flex min-h-0 flex-1 flex-col gap-4 px-4 py-4 sm:px-5">
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
              {renderedMessages.length === 0 ? (
                <div className="grid min-h-[45svh] place-items-center rounded-lg border border-dashed bg-background px-4 text-center text-sm text-muted-foreground">
                  Ask anything to start a streamed response.
                </div>
              ) : (
                renderedMessages.map((message) => (
                  <article
                    key={message.id}
                    className={cn(
                      "flex",
                      message.role === "user" ? "justify-end" : "justify-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-6",
                        message.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "border bg-background",
                      )}
                    >
                      {message.text || (
                        <span className="text-muted-foreground">
                          Streaming...
                        </span>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>

            {error ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error.message}
              </p>
            ) : null}

            <form className="flex gap-2 border-t pt-4" onSubmit={handleSubmit}>
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Type a message"
                disabled={isStreaming}
                className="h-10 rounded-md bg-background"
              />
              {isStreaming ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  className="rounded-md"
                  onClick={stop}
                  aria-label="Stop response"
                >
                  <Square aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="icon-lg"
                  className="rounded-md"
                  disabled={!input.trim()}
                  aria-label="Send message"
                >
                  <Send aria-hidden="true" />
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  )
}

export default App
