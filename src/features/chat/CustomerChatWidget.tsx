import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { MessageSquare, X, Send, Bot, Clock, CheckCircle } from 'lucide-react';

const API_BASE = '/api/v1';
const MOCK_CUSTOMER_ID = '33333333-3333-3333-3333-333333333331';

const isRefused = (error: any) => error?.response?.status === 403;

interface ChatMessage {
  id: string;
  senderType: 'CUSTOMER' | 'CSR' | 'SYSTEM';
  senderName?: string;
  messageText: string;
  createdAt: string;
}

interface ChatConversation {
  id: string;
  customerId: string;
  status: string;
  subject?: string;
  lastMessageAt: string;
  messages?: ChatMessage[];
  unreadCount?: number;
}

export default function CustomerChatWidget() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [initialSubject, setInitialSubject] = useState('Service & Scheduling Question');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch conversations for this customer
  const { data: conversations = [], isLoading: convLoading, error: convError } = useQuery<ChatConversation[]>({
    queryKey: ['customer_chat_conversations', MOCK_CUSTOMER_ID],
    queryFn: async () => {
      const res = await axios.get(`${API_BASE}/comms/chat/conversations?customerId=${MOCK_CUSTOMER_ID}`);
      return res.data;
    },
    // A refusal is final: retrying it would use up the customer's API rate limit.
    retry: (count, error) => !isRefused(error) && count < 3,
    refetchInterval: query => isRefused(query.state.error) ? false : isOpen ? 3000 : 15000 // Poll every 3s when open
  });

  // Active conversation is the latest open or active conversation
  const activeConversation = conversations[0] || null;

  // 2. Fetch full message history for active conversation
  const { data: conversationDetails, isLoading: detailsLoading } = useQuery<ChatConversation>({
    queryKey: ['customer_chat_details', activeConversation?.id],
    queryFn: async () => {
      if (!activeConversation?.id) return null;
      const res = await axios.get(`${API_BASE}/comms/chat/conversations/${activeConversation.id}`);
      return res.data;
    },
    enabled: !!activeConversation?.id,
    refetchInterval: isOpen ? 3000 : false
  });

  const messages: ChatMessage[] = conversationDetails?.messages || activeConversation?.messages || [];

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Start new conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: async (payload: { customerId: string; subject: string; initialMessage: string }) => {
      return (await axios.post(`${API_BASE}/comms/chat/conversations`, {
        customerId: payload.customerId,
        subject: payload.subject,
        initialMessage: payload.initialMessage,
        senderType: 'CUSTOMER'
      })).data;
    },
    onSuccess: () => {
      setMessageInput('');
      queryClient.invalidateQueries({ queryKey: ['customer_chat_conversations'] });
    }
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (payload: { conversationId: string; messageText: string }) => {
      return (await axios.post(`${API_BASE}/comms/chat/conversations/${payload.conversationId}/messages`, {
        senderType: 'CUSTOMER',
        messageText: payload.messageText
      })).data;
    },
    onSuccess: () => {
      setMessageInput('');
      queryClient.invalidateQueries({ queryKey: ['customer_chat_details', activeConversation?.id] });
      queryClient.invalidateQueries({ queryKey: ['customer_chat_conversations'] });
    }
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    if (!activeConversation) {
      createConversationMutation.mutate({
        customerId: MOCK_CUSTOMER_ID,
        subject: initialSubject,
        initialMessage: messageInput.trim()
      });
    } else {
      sendMessageMutation.mutate({
        conversationId: activeConversation.id,
        messageText: messageInput.trim()
      });
    }
  };

  if (isRefused(convError)) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window Panel */}
      {isOpen && (
        <div className="mb-3 w-[360px] sm:w-[400px] h-[520px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 flex justify-between items-center shadow-sm">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-white">
                  <Bot size={20} />
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 border-2 border-blue-600 rounded-full"></span>
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">Live Support & Dispatch</h3>
                <p className="text-[11px] text-blue-100 flex items-center gap-1 mt-0.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-400"></span>
                  CSR Team Online
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              title="Close chat"
            >
              <X size={18} />
            </button>
          </div>

          {/* Conversation Body */}
          <div className="flex-1 p-4 overflow-y-auto bg-gray-50/70 space-y-3">
            {convLoading || detailsLoading ? (
              <div className="flex items-center justify-center h-full text-xs text-gray-400">
                Loading support channel...
              </div>
            ) : !activeConversation && messages.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-center p-6 space-y-4">
                <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                  <MessageSquare size={28} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">How can we help today?</h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-[240px]">
                    Ask about technician arrival times, pest treatments, or reschedule services.
                  </p>
                </div>
                <div className="w-full">
                  <label className="block text-[11px] font-semibold text-gray-600 text-left mb-1">Inquiry Topic</label>
                  <select
                    value={initialSubject}
                    onChange={(e) => setInitialSubject(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-lg p-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Technician ETA & Route">Technician ETA & Arrival</option>
                    <option value="Reschedule Service">Reschedule Appointment</option>
                    <option value="Chemical & Safety Info">Chemical & Safety Info</option>
                    <option value="Billing & Invoices">Billing & Invoices</option>
                    <option value="Pest Resurgence Report">Report Pest Resurgence</option>
                  </select>
                </div>
              </div>
            ) : (
              <>
                {/* Notice banner */}
                <div className="text-center my-1">
                  <span className="text-[10px] text-gray-600 bg-gray-200/80 px-2.5 py-1 rounded-full font-medium">
                    {activeConversation?.subject || 'Support Request'}
                  </span>
                </div>

                {/* Message items */}
                {messages.map((msg) => {
                  const isMe = msg.senderType === 'CUSTOMER';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="flex items-end gap-1.5 max-w-[85%]">
                        {!isMe && (
                          <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] shrink-0 mb-1">
                            <Bot size={12} />
                          </div>
                        )}
                        <div
                          className={`p-3 rounded-2xl text-xs leading-relaxed ${
                            isMe
                              ? 'bg-blue-600 text-white rounded-br-xs shadow-xs'
                              : 'bg-white text-gray-800 border border-gray-200 rounded-bl-xs shadow-xs'
                          }`}
                        >
                          {!isMe && (
                            <div className="text-[10px] font-bold text-blue-600 mb-0.5">
                              {msg.senderName || 'Support Agent'}
                            </div>
                          )}
                          <p className="whitespace-pre-wrap">{msg.messageText}</p>
                        </div>
                      </div>
                      <span className="text-[9px] text-gray-400 mt-1 px-1 flex items-center gap-1">
                        <Clock size={9} />
                        {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                      </span>
                    </div>
                  );
                })}

                {/* Status notice */}
                {activeConversation?.status === 'WAITING_ON_AGENT' && (
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-400 justify-start pl-8 italic">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>
                    Representative is reviewing your message...
                  </div>
                )}

                {activeConversation?.status === 'RESOLVED' && (
                  <div className="bg-green-50 border border-green-200 p-2 rounded-lg text-center text-xs text-green-700 flex items-center justify-center gap-1.5">
                    <CheckCircle size={14} />
                    This conversation has been marked resolved. Send a message to reopen.
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Message Input Footer */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
            <input
              type="text"
              placeholder={activeConversation ? "Type a reply..." : "Type your message to start chat..."}
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              className="flex-1 text-xs border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              type="submit"
              disabled={!messageInput.trim() || createConversationMutation.isPending || sendMessageMutation.isPending}
              className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl shadow-xs transition-colors"
              title="Send Message"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Action Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-full shadow-xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 relative"
        title="Live Support Chat"
      >
        {isOpen ? (
          <X size={24} />
        ) : (
          <>
            <MessageSquare size={24} />
            <span className="absolute -top-1 -right-1 flex h-4 w-4">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4 w-4 bg-green-500 border-2 border-white"></span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
