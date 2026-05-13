'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Send, RefreshCw, User, Bot } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

const initialMessages: Message[] = [
  {
    id: '1',
    role: 'assistant',
    text: "Good morning, Margaret! 😊 I'm here to help you today. How are you feeling? Did you sleep well last night?",
    timestamp: new Date(),
  },
];

const sampleReplies: Record<string, string> = {
  default: "I'm here to help you, Margaret. You can ask me about your medications, how you're feeling, or anything else on your mind.",
  medication: "Your morning medications are: Metformin 500mg, Lisinopril 10mg, and Aspirin 81mg. You should take them with breakfast. Have you taken them yet today?",
  feeling: "I'm glad you checked in! Based on your health readings, everything looks stable. Your heart rate is 72 bpm and oxygen levels are great at 97%. Is there anything specific bothering you?",
  help: "Of course! I can help you with medication reminders, check your health status, call your caregiver Sarah, or just have a conversation. What would you like to do?",
  caregiver: "I'll let Sarah know you'd like to speak with her. She was last notified about your health status 30 minutes ago and everything looked good. Would you like me to send her a message?",
  emergency: "I'm alerting your caregiver Sarah right now. Please stay calm and don't move if you've fallen. Help is on the way. Should I also call 911?",
};

function getReply(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('medication') || lower.includes('medicine') || lower.includes('pill')) return sampleReplies.medication;
  if (lower.includes('feel') || lower.includes('health') || lower.includes('okay') || lower.includes('fine')) return sampleReplies.feeling;
  if (lower.includes('help')) return sampleReplies.help;
  if (lower.includes('caregiver') || lower.includes('sarah') || lower.includes('call')) return sampleReplies.caregiver;
  if (lower.includes('emergency') || lower.includes('fall') || lower.includes('hurt') || lower.includes('pain')) return sampleReplies.emergency;
  return sampleReplies.default;
}

const suggestions = [
  'Did I take my morning pills?',
  "How's my health today?",
  'Call my caregiver',
  "I don't feel well",
];

export default function VoicePage() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  function sendMessage(text: string) {
    if (!text.trim()) return;
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text.trim(),
      timestamp: new Date(),
    };
    setMessages((m) => [...m, userMsg]);
    setInputText('');
    setIsTyping(true);

    setTimeout(() => {
      const reply = getReply(text);
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: reply,
        timestamp: new Date(),
      };
      setMessages((m) => [...m, aiMsg]);
      setIsTyping(false);
    }, 1200 + Math.random() * 600);
  }

  function toggleListening() {
    setIsListening(!isListening);
    if (!isListening) {
      setTimeout(() => {
        setIsListening(false);
        sendMessage("How am I doing today?");
      }, 2500);
    }
  }

  return (
    <div className="elderly-view flex flex-col h-screen max-h-screen">
      {/* Header */}
      <div className="px-6 md:px-8 py-5 border-b border-border bg-card">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-elderly-2xl font-bold text-foreground">Voice Assistant</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2 h-2 bg-health-green rounded-full" />
            <span className="text-sm text-muted-foreground">Your AI companion is active</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 md:px-8 py-5">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={cn('flex gap-3', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}
            >
              <div className={cn(
                'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0',
                msg.role === 'user' ? 'bg-primary text-white' : 'bg-health-purple-light'
              )}>
                {msg.role === 'user'
                  ? <User className="w-4 h-4" />
                  : <span className="text-base">🤖</span>
                }
              </div>
              <div className={cn(
                'max-w-sm rounded-2xl px-4 py-3',
                msg.role === 'user'
                  ? 'bg-primary text-white rounded-tr-sm'
                  : 'bg-card border border-border rounded-tl-sm'
              )}>
                <p className={cn(
                  'text-elderly-base leading-relaxed',
                  msg.role === 'user' ? 'text-white' : 'text-foreground'
                )}>
                  {msg.text}
                </p>
                <div className={cn(
                  'text-xs mt-1.5',
                  msg.role === 'user' ? 'text-white/60 text-right' : 'text-muted-foreground'
                )}>
                  {format(msg.timestamp, 'h:mm a')}
                </div>
              </div>
            </motion.div>
          ))}

          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-3"
            >
              <div className="w-9 h-9 rounded-full bg-health-purple-light flex items-center justify-center flex-shrink-0">
                <span className="text-base">🤖</span>
              </div>
              <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1 items-center h-6">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Suggestions */}
      <div className="px-6 md:px-8 py-3 border-t border-border bg-background">
        <div className="max-w-2xl mx-auto">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="flex-shrink-0 text-sm px-3 py-1.5 rounded-full bg-secondary text-foreground hover:bg-primary/10 hover:text-primary transition-all border border-border"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Input area */}
      <div className="px-6 md:px-8 py-5 border-t border-border bg-card">
        <div className="max-w-2xl mx-auto">
          <div className="flex gap-3 items-end">
            {/* Voice button */}
            <motion.button
              onClick={toggleListening}
              whileTap={{ scale: 0.94 }}
              className={cn(
                'relative w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all',
                isListening
                  ? 'bg-health-red text-white shadow-emergency'
                  : 'bg-health-purple-light text-health-purple hover:bg-health-purple/20'
              )}
            >
              {isListening && (
                <span className="absolute inset-0 rounded-2xl bg-health-red animate-ping opacity-30" />
              )}
              {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </motion.button>

            {/* Text input */}
            <div className="flex-1 flex items-end gap-2 bg-secondary rounded-2xl px-4 py-3">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(inputText);
                  }
                }}
                placeholder={isListening ? 'Listening...' : 'Type a message or press the mic...'}
                rows={1}
                className="flex-1 bg-transparent text-foreground placeholder-muted-foreground text-elderly-base resize-none focus:outline-none"
                style={{ maxHeight: '120px' }}
              />
              <button
                onClick={() => sendMessage(inputText)}
                disabled={!inputText.trim()}
                className="w-8 h-8 bg-primary rounded-xl flex items-center justify-center text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-primary/90 transition-all flex-shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {isListening && (
            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-center text-sm text-health-red mt-3 font-medium"
            >
              🎙 Listening... speak clearly
            </motion.p>
          )}
        </div>
      </div>
    </div>
  );
}
