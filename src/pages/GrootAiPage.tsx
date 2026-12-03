import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  GrootAvatar,
  Input,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import {
  focusService,
  getErrorMessage,
  grootService,
  habitService,
  taskService,
} from '@/services';
import type { GrootAction, GrootHistoryMessage } from '@/types';
import { cn } from '@/utils';

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  executedLabels?: string[];
  error?: boolean;
  retryPrompt?: string;
}

const DEFAULT_WELCOME_ENTRY: ChatEntry = {
  id: 'welcome',
  role: 'assistant',
  content:
    'I am Groot, your FocusFlow AI companion powered by the local Qwen2.5-0.5B Instruct model and live MySQL workspace context. Ask about your focus minutes, tasks, or streaks, or command me to create tasks, habits, and focus sessions.',
  timestamp: 'Ready',
};

const SUGGESTED_PROMPTS = [
  'How are my focus minutes and streaks looking today?',
  'Show my pending tasks',
  'Create a high priority task to review project docs',
  'Add a daily reading habit',
  'Start a 25 minute focus session',
  'Give me 3 tips to avoid browser distractions',
] as const;

function getHistoryKey(userId: number): string {
  return `focusflow_groot_history_${userId}`;
}

function loadStoredMessages(userId: number): ChatEntry[] {
  if (!userId) return [DEFAULT_WELCOME_ENTRY];
  try {
    const raw = localStorage.getItem(getHistoryKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as ChatEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed stored history
  }
  return [DEFAULT_WELCOME_ENTRY];
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function FormattedAiText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" />;
        }
        if (/^[-*•]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-light" />
              <span>{renderInlineBold(trimmed.replace(/^[-*•]\s+/, ''))}</span>
            </div>
          );
        }
        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="font-mono text-xs font-bold text-primary-light">{numMatch[1]}</span>
              <span>{renderInlineBold(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export function GrootAiPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [messages, setMessages] = useState<ChatEntry[]>(() => loadStoredMessages(userId));
  const [prompt, setPrompt] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!userId) return;
    try {
      localStorage.setItem(getHistoryKey(userId), JSON.stringify(messages.slice(-50)));
    } catch {
      // Ignore quota errors
    }
  }, [messages, userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const exportTranscript = (entries: ChatEntry[]) => {
    const content = entries
      .map((m) => `[${m.timestamp}] ${m.role === 'user' ? 'You' : 'Groot'}: ${m.content}`)
      .join('\n\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `groot_chat_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const executeGrootActions = async (
    actions: GrootAction[],
    currentMessages: ChatEntry[],
  ): Promise<{ labels: string[]; cleared?: boolean }> => {
    const executed: string[] = [];
    let cleared = false;

    for (const act of actions) {
      const type = String(act.type || '').toUpperCase();
      if (!type || type === 'NONE') continue;

      const payload = (act as { payload?: Record<string, unknown> }).payload ?? {};
      const title = String(act.title || payload.title || '').trim();

      if (type === 'CREATE_TASK' || type === 'ADD_TASK') {
        const taskTitle = title || 'New Focus Task';
        await taskService.createTask({
          user_id: userId,
          title: taskTitle,
          description: act.description ? String(act.description) : '',
          category: String(act.category || payload.category || 'General'),
          priority: (act.priority || payload.priority || 'medium') as 'low' | 'medium' | 'high',
        });
        window.dispatchEvent(new Event('ff:workspace-updated'));
        executed.push(`Created task: "${taskTitle}"`);
      } else if (type === 'CREATE_HABIT' || type === 'ADD_HABIT') {
        const habitTitle = title || 'Daily Habit';
        await habitService.createHabit({
          user_id: userId,
          title: habitTitle,
          icon: String(act.icon || payload.icon || 'bolt'),
          frequency: 'Daily',
        });
        window.dispatchEvent(new Event('ff:workspace-updated'));
        executed.push(`Created habit: "${habitTitle}"`);
      } else if (type === 'CHECK_OFF_HABIT' || type === 'COMPLETE_HABIT') {
        const { habits } = await habitService.getHabits(userId);
        const match = habits.find(
          (h) => h.title.toLowerCase() === title.toLowerCase() || h.title.toLowerCase().includes(title.toLowerCase()),
        );
        if (match) {
          await habitService.toggleHabit({ user_id: userId, habit_id: match.id });
          window.dispatchEvent(new Event('ff:workspace-updated'));
          executed.push(`Checked off habit: "${match.title}"`);
        }
      } else if (type === 'DELETE_HABIT') {
        const { habits } = await habitService.getHabits(userId);
        const match = habits.find((h) => h.title.toLowerCase().includes(title.toLowerCase()));
        if (match) {
          await habitService.deleteHabit({ user_id: userId, habit_id: match.id });
          window.dispatchEvent(new Event('ff:workspace-updated'));
          executed.push(`Deleted habit: "${match.title}"`);
        }
      } else if (type === 'LOG_DISTRACTION') {
        const reason = title || String(act.description || 'Logged via Groot AI');
        await focusService.logDistraction({
          user_id: userId,
          reason,
          category: String(act.category || payload.category || 'Other'),
          duration_seconds: 15,
        });
        executed.push(`Logged distraction: "${reason}"`);
      } else if (type === 'START_FOCUS_TIMER' || type === 'START_TIMER') {
        executed.push('Opening Focus Timer');
        navigate(ROUTES.TIMER);
      } else if (type === 'LIST_TASKS' || type === 'OPEN_TASKS' || type === 'SHOW_TASKS') {
        executed.push('Opening Tasks Manager');
        navigate(ROUTES.TASKS);
      } else if (type === 'HABIT_STATUS' || type === 'OPEN_HABITS' || type === 'SHOW_HABITS') {
        executed.push('Opening Habits Tracker');
        navigate(ROUTES.HABITS);
      } else if (type === 'GET_FOCUS_SUMMARY' || type === 'OPEN_INSIGHTS' || type === 'SHOW_INSIGHTS') {
        executed.push('Opening Productivity Insights');
        navigate(ROUTES.INSIGHTS);
      } else if (type === 'NAVIGATE_TAB' || type === 'NAVIGATE') {
        const dest = String(payload.tab || payload.screen || payload.route || '').toLowerCase();
        if (dest.includes('timer') || dest.includes('focus')) navigate(ROUTES.TIMER);
        else if (dest.includes('habit')) navigate(ROUTES.HABITS);
        else if (dest.includes('task')) navigate(ROUTES.TASKS);
        else if (dest.includes('analytic') || dest.includes('insight')) navigate(ROUTES.INSIGHTS);
        else if (dest.includes('distract')) navigate(ROUTES.DISTRACTION_ANALYSIS);
        else if (dest.includes('profile') || dest.includes('setting')) navigate(ROUTES.PROFILE);
        else navigate(ROUTES.DASHBOARD);
        executed.push(`Navigated to ${dest || 'dashboard'}`);
      } else if (type === 'EXPORT_CHAT') {
        exportTranscript(currentMessages);
        executed.push('Exported chat transcript');
      } else if (type === 'OPEN_EXPORT' || type === 'EXPORT_DATA') {
        executed.push('Opening Export Data');
        navigate(ROUTES.EXPORT);
      } else if (type === 'CLEAR_CHAT') {
        cleared = true;
      } else if (type === 'BLOCK_APPS' || type === 'UNBLOCK_APPS') {
        executed.push('App blocking is Android-only; use Strict Focus Mode in the web Timer');
      }
    }
    return { labels: executed, cleared };
  };

  const sendMessage = async (textToSend: string, options?: { isRetry?: boolean; removeEntryId?: string }) => {
    const clean = textToSend.trim();
    if (!clean || !userId || isSending) return;

    const userMsg: ChatEntry = {
      id: crypto.randomUUID(),
      role: 'user',
      content: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const baseMessages = options?.removeEntryId
      ? messages.filter((m) => m.id !== options.removeEntryId)
      : messages;

    const nextMessages = options?.isRetry ? baseMessages : [...baseMessages, userMsg];

    const history: GrootHistoryMessage[] = baseMessages
      .filter((m) => m.id !== 'welcome' && !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages(nextMessages);
    if (!options?.isRetry) setPrompt('');
    setIsSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await grootService.askGroot(
        {
          user_id: userId,
          prompt: clean,
          message: clean,
          history,
        },
        { signal: controller.signal },
      );

      const replyText =
        res.reply ||
        res.insight ||
        res.response ||
        res.message ||
        'I processed your request.';

      const rawActions: GrootAction[] = [
        ...(Array.isArray(res.actions) ? res.actions : []),
        ...(res.action ? [res.action] : []),
      ];

      let executedLabels: string[] = [];
      if (rawActions.length > 0) {
        try {
          const outcome = await executeGrootActions(rawActions, nextMessages);
          if (outcome.cleared) {
            setMessages([DEFAULT_WELCOME_ENTRY]);
            localStorage.removeItem(getHistoryKey(userId));
            showToast({ variant: 'info', title: 'Chat history cleared' });
            return;
          }
          executedLabels = outcome.labels;
          if (executedLabels.length > 0) {
            showToast({
              variant: 'success',
              title: 'Groot action executed',
              description: executedLabels.join(' • '),
            });
          }
        } catch (actErr) {
          showToast({
            variant: 'error',
            title: 'Action execution failed',
            description: getErrorMessage(actErr),
          });
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          executedLabels,
        },
      ]);
    } catch (err) {
      if ((err as { name?: string })?.name === 'CanceledError' || controller.signal.aborted) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: 'Response generation stopped.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }

      const errMsg = getErrorMessage(err, 'Could not reach Groot AI service.');
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: errMsg,
          timestamp: 'Failed',
          error: true,
          retryPrompt: clean,
        },
      ]);
      showToast({ variant: 'error', title: 'Groot AI error', description: errMsg });
    } finally {
      abortRef.current = null;
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(prompt);
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleClearChat = () => {
    setClearConfirmOpen(false);
    setMessages([DEFAULT_WELCOME_ENTRY]);
    if (userId) localStorage.removeItem(getHistoryKey(userId));
    showToast({ variant: 'info', title: 'Chat history cleared' });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Chat Panel */}
      <Card padding="none" className="flex h-[65vh] min-h-[440px] flex-col lg:col-span-8 lg:h-[calc(100vh-11rem)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <GrootAvatar size={40} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-text">Groot AI Companion</h2>
                <Badge variant="primary">Qwen2.5-0.5B SLM</Badge>
              </div>
              <p className="text-xs text-muted">
                Connected to ask_groot.php with live FocusFlow MySQL metrics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => exportTranscript(messages)}
              leftIcon={<Download className="h-3.5 w-3.5" />}
              title="Export chat transcript"
            >
              Export
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={messages.length <= 1}
              onClick={() => setClearConfirmOpen(true)}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Clear
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}
            >
              {msg.role === 'assistant' && <GrootAvatar size={32} className="mt-0.5 shrink-0" />}

              <div
                className={cn(
                  'max-w-[82%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'bg-primary text-white'
                    : msg.error
                      ? 'border border-danger/35 bg-danger/10 text-danger'
                      : 'border border-border bg-surface-variant text-text',
                )}
              >
                {msg.error && (
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Request failed</span>
                  </div>
                )}

                <FormattedAiText text={msg.content} />

                {msg.executedLabels && msg.executedLabels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {msg.executedLabels.map((lbl, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-lg border border-success/35 bg-success/12 px-2 py-0.5 text-[11px] font-semibold text-success"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {lbl}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <p
                    className={cn(
                      'text-[10px]',
                      msg.role === 'user' ? 'text-white/75' : 'text-muted',
                    )}
                  >
                    {msg.timestamp}
                  </p>

                  <div className="flex items-center gap-1.5">
                    {msg.error && msg.retryPrompt && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void sendMessage(msg.retryPrompt!, {
                            isRetry: true,
                            removeEntryId: msg.id,
                          })
                        }
                        leftIcon={<RefreshCw className="h-3 w-3" />}
                      >
                        Retry
                      </Button>
                    )}

                    {msg.role === 'assistant' && !msg.error && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, msg.content)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-muted transition-colors hover:bg-surface hover:text-text"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-success" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-3">
              <GrootAvatar size={32} />
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface-variant px-4 py-3 text-xs text-muted">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary-light" />
                <span>Groot is thinking...</span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2.5 border-t border-border bg-surface p-4"
        >
          <div className="flex-1">
            <Input
              placeholder="Ask Groot about your stats, or say 'Create a task to...'"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isSending}
            />
          </div>

          {isSending ? (
            <Button
              type="button"
              size="lg"
              variant="danger"
              onClick={handleStop}
              leftIcon={<Square className="h-3.5 w-3.5 fill-current" />}
            >
              Stop
            </Button>
          ) : (
            <Button
              type="submit"
              size="lg"
              disabled={!prompt.trim()}
              leftIcon={<Send className="h-4 w-4" />}
            >
              Send
            </Button>
          )}
        </form>
      </Card>

      {/* Suggestions Sidebar */}
      <Card padding="lg" className="h-fit space-y-4 lg:col-span-4">
        <div className="flex items-center gap-3">
          <img
            src="/images/groot-ai-3d.jpg"
            alt="Groot AI 3D Emblem"
            loading="lazy"
            decoding="async"
            className="ff-float h-12 w-12 shrink-0 rounded-2xl border border-primary/35 object-cover shadow-[var(--ff-shadow-sm)]"
          />
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-primary-light uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Quick Commands</span>
            </div>
            <p className="mt-0.5 text-xs text-muted">Instant actions &amp; live stats</p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-muted">
          Click any prompt below to query your live MySQL metrics or trigger FocusFlow actions:
        </p>

        <div className="space-y-2">
          {SUGGESTED_PROMPTS.map((item) => (
            <button
              key={item}
              type="button"
              disabled={isSending}
              onClick={() => void sendMessage(item)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-surface-variant/60 px-3.5 py-2.5 text-left text-xs font-medium text-text transition-colors hover:border-primary/40 hover:bg-surface-hover disabled:opacity-50"
            >
              <span>{item}</span>
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary-light" />
            </button>
          ))}
        </div>
      </Card>
      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={handleClearChat}
        title="Clear conversation history?"
        description="This removes your saved Groot AI chat messages from this browser."
        confirmLabel="Clear Chat"
      />
    </div>
  );
}
