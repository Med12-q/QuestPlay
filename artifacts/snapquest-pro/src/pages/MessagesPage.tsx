import { useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/Layout";
import { Avatar } from "@/components/Avatar";
import { useListConversations, useGetConversation, useSendMessage, getListConversationsQueryKey, getGetConversationQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Send, MessageCircle, Loader2, ArrowLeft } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { motion } from "framer-motion";

export default function MessagesPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);
  const [messageText, setMessageText] = useState("");

  const { data: conversations = [], isLoading: loadingConvs } = useListConversations({
    query: { queryKey: getListConversationsQueryKey(), enabled: !!user }
  });
  const { data: messages = [], isLoading: loadingMsgs } = useGetConversation(selectedConvId!, {
    query: { queryKey: getGetConversationQueryKey(selectedConvId!), enabled: !!selectedConvId }
  });

  const sendMutation = useSendMessage();
  const convList = conversations as any[];
  const msgList = messages as any[];
  const selectedConv = convList.find((c: any) => c.id === selectedConvId);

  if (!user) { setLocation("/"); return null; }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedConvId) return;
    sendMutation.mutate({ conversationId: selectedConvId, data: { content: messageText.trim() } }, {
      onSuccess: () => {
        setMessageText("");
        queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(selectedConvId) });
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      }
    });
  };

  return (
    <Layout>
      <div className="flex h-screen md:h-[calc(100vh-0px)] max-h-screen">
        {/* Conversation List */}
        <div className={`${selectedConvId ? "hidden md:flex" : "flex"} flex-col w-full md:w-80 border-r border-border`}>
          <div className="p-4 border-b border-border">
            <h1 className="text-xl font-bold gradient-text">Messages</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingConvs ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : convList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center px-4">
                <MessageCircle className="w-12 h-12 text-muted-foreground mb-3" />
                <h3 className="font-semibold text-foreground mb-1">Pas de messages</h3>
                <p className="text-sm text-muted-foreground">Commence a discuter avec quelqu'un</p>
              </div>
            ) : convList.map((conv: any) => (
              <div
                key={conv.id}
                onClick={() => setSelectedConvId(conv.id)}
                className={`flex items-center gap-3 p-4 cursor-pointer transition-all hover:bg-secondary border-b border-border/50 ${selectedConvId === conv.id ? "bg-primary/5 border-l-2 border-l-primary" : ""}`}
                data-testid={`conversation-${conv.id}`}
              >
                <Avatar src={conv.participant.avatarUrl} name={conv.participant.displayName} size="sm" isVerified={conv.participant.isVerified} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="font-semibold text-sm text-foreground truncate">{conv.participant.displayName}</p>
                    {conv.lastMessageAt && <p className="text-xs text-muted-foreground flex-shrink-0">{formatRelativeTime(conv.lastMessageAt)}</p>}
                  </div>
                  {conv.lastMessage && <p className="text-xs text-muted-foreground truncate">{conv.lastMessage}</p>}
                </div>
                {conv.unreadCount > 0 && (
                  <span className="w-5 h-5 rounded-full gradient-primary text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                    {conv.unreadCount}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Chat Panel */}
        {selectedConvId && selectedConv ? (
          <div className={`${selectedConvId ? "flex" : "hidden md:flex"} flex-1 flex-col`}>
            {/* Header */}
            <div className="flex items-center gap-3 p-4 border-b border-border">
              <button onClick={() => setSelectedConvId(null)} className="md:hidden text-muted-foreground hover:text-foreground mr-1">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <Avatar src={selectedConv.participant.avatarUrl} name={selectedConv.participant.displayName} size="sm" isVerified={selectedConv.participant.isVerified} />
              <div>
                <p className="font-semibold text-foreground text-sm">{selectedConv.participant.displayName}</p>
                <p className="text-xs text-muted-foreground">@{selectedConv.participant.username}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loadingMsgs ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : msgList.length === 0 ? (
                <p className="text-center text-muted-foreground text-sm py-8">Commence la conversation !</p>
              ) : msgList.map((m: any) => {
                const isMe = m.senderId === user.id;
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    data-testid={`message-${m.id}`}
                  >
                    <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${isMe ? "gradient-primary text-white rounded-br-sm" : "bg-card border border-border text-foreground rounded-bl-sm"}`}>
                      {m.content}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 border-t border-border flex gap-3 items-center">
              <input
                type="text"
                data-testid="input-message"
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                placeholder="Tapez un message..."
                className="flex-1 bg-secondary border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
              />
              <button
                type="submit"
                data-testid="button-send-message"
                disabled={!messageText.trim() || sendMutation.isPending}
                className="p-3 rounded-xl gradient-primary text-white disabled:opacity-50 transition-all"
              >
                {sendMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </button>
            </form>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center text-center text-muted-foreground">
            <div>
              <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="font-medium">Selectionne une conversation</p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
