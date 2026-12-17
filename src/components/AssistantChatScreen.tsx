import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Compass, Scale, Coins, Sparkles, AlertCircle, RotateCcw } from 'lucide-react';
import type { ChatMessage, DestinationProfile } from '../types/wedding';
import { formatShortLocalCurrency } from '../data/globalDestinations';

interface AssistantChatScreenProps {
  destination: DestinationProfile;
  guestCount: number;
  totalBudgetUsd: number;
  messages: ChatMessage[];
  onUpdateMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}

export const AssistantChatScreen: React.FC<AssistantChatScreenProps> = ({
  destination,
  guestCount,
  totalBudgetUsd,
  messages,
  onUpdateMessages,
}) => {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const quickPrompts = [
    {
      label: 'Legal paperwork & residency',
      icon: Scale,
      prompt: `What are the exact legal marriage requirements, apostilles, and residency timelines for international couples marrying in ${destination.city}, ${destination.country}?`,
    },
    {
      label: 'Cultural traditions & etiquette',
      icon: Compass,
      prompt: `Which local wedding customs and guest etiquette traditions in ${destination.city}, ${destination.country} should we honor during our celebration?`,
    },
    {
      label: `Budget plan (${formatShortLocalCurrency(totalBudgetUsd, destination)})`,
      icon: Coins,
      prompt: `How should we allocate a ${formatShortLocalCurrency(totalBudgetUsd, destination)} (${destination.currencyCode}) budget for ${guestCount} guests in ${destination.city}?`,
    },
  ];

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      destinationLabel: `${destination.city}, ${destination.country}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const assistantId = `a-${Date.now()}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      text: '',
      destinationLabel: `${destination.city}, ${destination.country}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyPayload = messages.map((m) => ({ role: m.role, text: m.text }));
    onUpdateMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInput('');
    setIsStreaming(true);

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          destination: {
            city: destination.city,
            country: destination.country,
            currencyCode: destination.currencyCode,
            currencySymbol: destination.currencySymbol,
            usdToLocalRate: destination.usdToLocalRate,
            legalResidencyDays: destination.legalResidencyDays,
            ceremonyStyle: destination.ceremonyStyle,
          },
          guestCount,
          budgetUsd: totalBudgetUsd,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${response.status})`);
      }

      if (!response.body) {
        throw new Error('Streaming response unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const clean = line.trim();
          if (!clean.startsWith('data:')) continue;
          const payloadStr = clean.slice(5).trim();
          if (!payloadStr) continue;
          const parsed = JSON.parse(payloadStr) as { text?: string; done?: boolean; error?: string };

          if (parsed.error) {
            throw new Error(parsed.error);
          }

          if (parsed.text) {
            onUpdateMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, text: m.text + parsed.text } : m))
            );
          }
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI wedding concierge.';
      setErrorMsg(msg);
      onUpdateMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.length > 0));
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-13rem)] min-h-[540px] bg-white border border-[#E4E6E1] rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#E4E6E1] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5A605A]">
            <span>AI Wedding Concierge</span>
            <span aria-hidden="true">·</span>
            <span>{destination.city}, {destination.country}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{guestCount} guests</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#171A17] mt-0.5">
            Local Legal, Cultural & Budget Advisor
          </h2>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onUpdateMessages([]);
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E6E1] text-xs font-medium text-[#5A605A] hover:text-[#171A17] hover:bg-[#F4F5F3]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Thread
          </button>
        )}
      </div>

      {/* Chat Transcript */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAFAFA]">
        {messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center space-y-5">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF3F0] text-[#2D4A3E] flex items-center justify-center mx-auto">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-2xl font-semibold text-[#171A17]">
                Ask anything about marrying in {destination.city}
              </h3>
              <p className="text-sm text-[#5A605A] leading-relaxed">
                Tailored automatically to {destination.country} legal filings, local customs, and your{' '}
                <span className="font-mono-num text-[#171A17]">
                  {formatShortLocalCurrency(totalBudgetUsd, destination)}
                </span>{' '}
                budget for {guestCount} guests.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
              {quickPrompts.map((qp) => {
                const Icon = qp.icon;
                return (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => sendMessage(qp.prompt)}
                    className="p-3.5 rounded-xl bg-white border border-[#E4E6E1] hover:border-[#2D4A3E] transition-colors text-left space-y-2"
                  >
                    <Icon className="w-4 h-4 text-[#2D4A3E]" />
                    <p className="text-xs font-semibold text-[#171A17]">{qp.label}</p>
                    <p className="text-[11px] text-[#5A605A] line-clamp-2">{qp.prompt}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className="text-[11px] text-[#5A605A] mb-1 px-1">
                {msg.role === 'user' ? 'You' : 'Atelier Vow Concierge'} · {msg.timestamp}
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#2D4A3E] text-white'
                    : 'bg-white border border-[#E4E6E1] text-[#171A17]'
                }`}
              >
                {msg.text || (isStreaming ? 'Checking regional guidance…' : '')}
              </div>
            </div>
          ))
        )}

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FDF2F2] border border-[#F5CACA] text-xs text-[#8A2C2C]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Assistant Unavailable</p>
              <p className="mt-0.5">{errorMsg}</p>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick Suggestions Strip + Composer */}
      <div className="p-4 bg-white border-t border-[#E4E6E1] space-y-2.5">
        {messages.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                type="button"
                disabled={isStreaming}
                onClick={() => sendMessage(qp.prompt)}
                className="px-3 py-1.5 rounded-lg bg-[#F4F5F3] hover:bg-[#EAECE7] text-xs font-medium text-[#171A17] whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {qp.label}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${destination.city} marriage laws, traditions, or budget…`}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D4D7D0] text-sm text-[#171A17] placeholder:text-[#7A807A] focus:outline-none focus:ring-2 focus:ring-[#2D4A3E]"
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            aria-label="Send message"
            className="min-w-[44px] min-h-[44px] px-4 rounded-xl bg-[#2D4A3E] hover:bg-[#233B31] text-white flex items-center justify-center transition-colors disabled:opacity-40"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
