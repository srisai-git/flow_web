import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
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
}

const SUGGESTED_PROMPTS = [
  'How are my focus minutes and streaks looking today?',
  'Create a high priority task to review project docs',
  'Add a daily reading habit',
  'Start a 25 minute focus session',
  'Give me 3 tips to avoid browser distractions',
] as const;

export function GrootAiPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! I am Groot, your FocusFlow AI companion. Ask me about your focus stats, break down goals, create tasks or habits, or jump straight into a focus sprint.',
      timestamp: 'Ready',
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const executeGrootActions = async (actions: GrootAction[]): Promise<string[]> => {
    const executed: string[] = [];
    for (const act of actions) {
      const type = String(act.type || '').toUpperCase();
      if (!type) continue;

      if (type === 'CREATE_TASK' || type === 'ADD_TASK') {
        const title = String(act.title || 'New Focus Task').trim();
        await taskService.createTask({
          user_id: userId,
          title,
          description: act.description ? String(act.description) : '',
          category: act.category ? String(act.category) : 'General',
          priority: act.priority || 'medium',
        });
        window.dispatchEvent(new Event('ff:workspace-updated'));
        executed.push(`Created task: "${title}"`);
      } else if (type === 'CREATE_HABIT' || type === 'ADD_HABIT') {
        const title = String(act.title || 'Daily Habit').trim();
        await habitService.createHabit({
          user_id: userId,
          title,
          icon: act.icon ? String(act.icon) : 'bolt',
          frequency: 'Daily',
        });
        window.dispatchEvent(new Event('ff:workspace-updated'));
        executed.push(`Created habit: "${title}"`);
      } else if (type === 'LOG_DISTRACTION') {
        const reason = String(act.title || act.description || 'Logged via Groot AI');
        await focusService.logDistraction({
          user_id: userId,
          reason,
          category: act.category ? String(act.category) : 'Other',
          duration_seconds: 15,
        });
        executed.push(`Logged distraction: "${reason}"`);
      } else if (type === 'START_FOCUS_TIMER' || type === 'START_TIMER') {
        executed.push('Opening Focus Timer');
        navigate(ROUTES.TIMER);
      } else if (type === 'OPEN_INSIGHTS' || type === 'SHOW_INSIGHTS') {
        executed.push('Opening Insights');
        navigate(ROUTES.INSIGHTS);
      } else if (type === 'OPEN_TASKS' || type === 'SHOW_TASKS') {
        executed.push('Opening Tasks');
        navigate(ROUTES.TASKS);
      } else if (type === 'OPEN_HABITS' || type === 'SHOW_HABITS') {
        executed.push('Opening Habits');
        navigate(ROUTES.HABITS);
      } else if (type === 'OPEN_EXPORT' || type === 'EXPORT_DATA') {
        executed.push('Opening Export');
        navigate(ROUTES.EXPORT);
      } else if (type === 'BLOCK_APPS' || type === 'UNBLOCK_APPS') {
        executed.push('App blocking is Android-only; use Strict Focus Mode in the web Timer');
      }
    }
    return executed;
  };

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || !userId || isSending) return;

    const userMsg: ChatEntry = {
      id: crypto.randomUUID(),
      role: 'user',
      content: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const history: GrootHistoryMessage[] = messages
      .filter((m) => m.id !== 'welcome' && !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setIsSending(true);

    try {
      const res = await grootService.askGroot({
        user_id: userId,
        prompt: clean,
        message: clean,
        history,
      });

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
          executedLabels = await executeGrootActions(rawActions);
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
      const errMsg = getErrorMessage(err, 'Could not reach Groot AI service.');
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: errMsg,
          timestamp: 'Error',
          error: true,
        },
      ]);
      showToast({ variant: 'error', title: 'Groot AI error', description: errMsg });
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(prompt);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: 'Conversation cleared. How can I help with your focus or tasks next?',
        timestamp: 'Ready',
      },
    ]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Chat Panel */}
      <Card padding="none" className="flex h-[calc(100vh-11rem)] min-h-[520px] flex-col lg:col-span-8">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <GrootAvatar size={40} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-text">Groot AI Companion</h2>
                <Badge variant="primary">ask_groot.php</Badge>
              </div>
              <p className="text-xs text-muted">
                Productivity-focused assistant connected to your live FocusFlow stats
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleClearChat}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Clear
          </Button>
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
                    <span>Connection notice</span>
                  </div>
                )}

                <p className="whitespace-pre-wrap">{msg.content}</p>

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

                <p
                  className={cn(
                    'text-[10px]',
                    msg.role === 'user' ? 'text-white/75' : 'text-muted',
                  )}
                >
                  {msg.timestamp}
                </p>
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-3">
              <GrootAvatar size={32} />
              <div className="rounded-2xl border border-border bg-surface-variant px-4 py-3 text-xs text-muted">
                Groot is thinking...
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
              placeholder="Ask Groot about your stats, or say 'Create a task to...' "
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isSending}
            />
          </div>
          <Button
            type="submit"
            size="lg"
            isLoading={isSending}
            disabled={!prompt.trim() || isSending}
            leftIcon={!isSending ? <Send className="h-4 w-4" /> : undefined}
          >
            Send
          </Button>
        </form>
      </Card>

      {/* Suggestions Sidebar */}
      <Card padding="lg" className="h-fit space-y-4 lg:col-span-4">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-primary-light uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Quick Commands</span>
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
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" />
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
