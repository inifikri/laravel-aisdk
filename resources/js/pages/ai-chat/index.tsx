import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { index as aiChatIndex } from '@/routes/ai-chat';
import { store as aiChatStore } from '@/actions/App/Http/Controllers/AiChatController';
import { Plus, Loader2, Paperclip, Mic, Image as ImageIcon, ArrowUp, FileText, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
}

interface Conversation {
    id: string;
    title: string;
    messages?: Message[];
}

interface Props {
    conversations: Conversation[];
    activeConversation?: Conversation;
}

export default function AiChat({ conversations, activeConversation }: Props) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [attachments, setAttachments] = useState<File[]>([]);
    const [previews, setPreviews] = useState<{ id: string; url: string; type: string; name: string }[]>([]);
    
    const { data, setData, post, processing, reset } = useForm({
        prompt: '',
        conversation_id: activeConversation?.id || null,
    });

    const scrollToBottom = () => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [activeConversation?.messages, processing]);

    useEffect(() => {
        // Generate previews for attachments
        const newPreviews = attachments.map((file) => {
            const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('audio/') ? 'audio' : 'file';
            return {
                id: Math.random().toString(36).substring(7),
                url: type === 'image' ? URL.createObjectURL(file) : '',
                type,
                name: file.name,
            };
        });

        setPreviews(newPreviews);

        // Cleanup URLs
        return () => {
            newPreviews.forEach((p) => {
                if (p.url) URL.revokeObjectURL(p.url);
            });
        };
    }, [attachments]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.prompt.trim()) return;
        
        post(aiChatStore().url, {
            onSuccess: () => {
                reset('prompt');
                setAttachments([]);
                setPreviews([]);
            },
        });
    };

    const handleUpload = (accept: string) => {
        if (fileInputRef.current) {
            fileInputRef.current.accept = accept;
            fileInputRef.current.click();
        }
    };

    const removeAttachment = (index: number) => {
        const newAttachments = [...attachments];
        newAttachments.splice(index, 1);
        setAttachments(newAttachments);
    };

    return (
        <>
            <Head title="AI Chat" />
            <div className="flex h-[calc(100vh-[var(--header-height)])] w-full flex-1 gap-0 bg-background overflow-hidden relative">
                {/* Sidebar - Conversations */}
                <div className="flex w-72 flex-col gap-4 border-r border-sidebar-border/50 bg-sidebar/30 p-4 shrink-0">
                    <div className="flex items-center justify-between px-2">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">History</h2>
                        <Link href={aiChatIndex().url}>
                            <Button variant="ghost" size="icon" className="size-8 rounded-full hover:bg-sidebar-accent">
                                <Plus className="size-4" />
                            </Button>
                        </Link>
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2">
                        <div className="flex flex-col gap-1">
                            {conversations.map((conv) => (
                                <Link
                                    key={conv.id}
                                    href={`/ai-chat/${conv.id}`}
                                    className={`group relative rounded-xl px-3 py-2.5 text-sm transition-all hover:bg-sidebar-accent ${
                                        activeConversation?.id === conv.id 
                                            ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium' 
                                            : 'text-sidebar-foreground/70 hover:text-sidebar-foreground'
                                    }`}
                                >
                                    <div className="truncate pr-4">{conv.title || 'Untitled Chat'}</div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Main Chat Area */}
                <div className="flex flex-1 flex-col relative h-full">
                    {/* Scrollable Messages Area */}
                    <div ref={scrollRef} className="absolute inset-0 overflow-y-auto scroll-smooth">
                        <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-10 pb-40">
                            {activeConversation?.messages?.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    {msg.role === 'user' ? (
                                        <div className="max-w-[85%] rounded-3xl bg-primary px-5 py-3 text-sm leading-relaxed text-primary-foreground shadow-sm whitespace-pre-wrap break-words">
                                            {msg.content}
                                        </div>
                                    ) : (
                                        <div className="flex w-full flex-col gap-2">
                                            <div className="text-[15px] leading-7 text-foreground/90 whitespace-pre-wrap break-words">
                                                {msg.content}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}

                            {processing && (
                                <div className="flex justify-start">
                                    <div className="flex items-center gap-3 text-sm text-muted-foreground/60">
                                        <Loader2 className="size-4 animate-spin" />
                                        <span className="animate-pulse">Assistant is thinking...</span>
                                    </div>
                                </div>
                            )}

                            {!activeConversation?.messages?.length && !processing && (
                                <div className="flex flex-col items-center justify-center py-20 text-center">
                                    <h1 className="mb-2 text-2xl font-semibold text-foreground/80">How can I help you today?</h1>
                                    <p className="text-muted-foreground/60">Upload a file or start typing to begin.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Fixed Input Area */}
                    <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-background via-background/95 to-transparent px-6 pb-8 pt-12 pointer-events-none">
                        <div className="mx-auto max-w-3xl pointer-events-auto">
                            <form 
                                onSubmit={submit} 
                                className="relative flex flex-col gap-0 rounded-[2rem] border border-sidebar-border bg-muted/60 p-1 shadow-sm transition-all focus-within:bg-muted/80"
                            >
                                {/* Attachment Previews Inside Input Bar */}
                                {previews.length > 0 && (
                                    <div className="flex flex-wrap gap-2 px-3 pt-3 pb-2">
                                        {previews.map((preview, index) => (
                                            <div key={preview.id} className="group relative flex size-12 items-center justify-center overflow-hidden rounded-xl border border-sidebar-border/50 bg-background shadow-xs">
                                                {preview.type === 'image' ? (
                                                    <img src={preview.url} alt={preview.name} className="size-full object-cover" />
                                                ) : preview.type === 'audio' ? (
                                                    <Mic className="size-4 text-muted-foreground" />
                                                ) : (
                                                    <FileText className="size-4 text-muted-foreground" />
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => removeAttachment(index)}
                                                    className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-foreground text-background opacity-0 transition-opacity group-hover:opacity-100"
                                                >
                                                    <X className="size-2.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="flex items-center gap-2 pl-1">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button 
                                                type="button" 
                                                variant="ghost" 
                                                size="icon" 
                                                className="size-10 rounded-full text-muted-foreground/60 hover:bg-background hover:text-primary transition-colors shrink-0"
                                            >
                                                <Plus className="size-5" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="start" side="top" className="w-48 rounded-2xl p-2 mb-2">
                                            <DropdownMenuItem 
                                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer"
                                                onClick={() => handleUpload('.pdf,.doc,.docx,.txt')}
                                            >
                                                <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
                                                    <FileText className="size-4" />
                                                </div>
                                                <span className="text-sm font-medium">Document</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem 
                                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer"
                                                onClick={() => handleUpload('image/*')}
                                            >
                                                <div className="flex size-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-500">
                                                    <ImageIcon className="size-4" />
                                                </div>
                                                <span className="text-sm font-medium">Image</span>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem 
                                                className="flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer"
                                                onClick={() => handleUpload('audio/*')}
                                            >
                                                <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500">
                                                    <Mic className="size-4" />
                                                </div>
                                                <span className="text-sm font-medium">Audio</span>
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>

                                    <input
                                        type="text"
                                        placeholder="Message Assistant..."
                                        className="flex-1 bg-transparent border-none outline-none ring-0 ring-offset-0 focus:ring-0 focus:ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0 focus:outline-none focus-visible:outline-none px-2 py-3 text-[15px] placeholder:text-muted-foreground/40"
                                        value={data.prompt}
                                        onChange={(e) => setData('prompt', e.target.value)}
                                        disabled={processing}
                                    />

                                    <Button 
                                        type="submit" 
                                        disabled={processing || !data.prompt.trim()} 
                                        className={`size-10 rounded-full p-0 shadow-md transition-all shrink-0 ${
                                            data.prompt.trim() ? 'bg-primary text-primary-foreground scale-100' : 'bg-muted text-muted-foreground/30 scale-95'
                                        }`}
                                    >
                                        {processing ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
                                    </Button>

                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        className="hidden" 
                                        multiple 
                                        onChange={(e) => setAttachments([...attachments, ...Array.from(e.target.files || [])])}
                                    />
                                </div>
                            </form>
                            <p className="mt-3 text-center text-[11px] text-muted-foreground/40">
                                Assistant can make mistakes. Check important info.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

AiChat.layout = {
    breadcrumbs: [
        {
            title: 'AI Chat',
            href: aiChatIndex(),
        },
    ],
};
