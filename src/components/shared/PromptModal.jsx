
import { AnimatePresence, motion } from "framer-motion";
import { X, Sparkles, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function PromptModal({
    isOpen,
    onClose,
    onSubmit,
    title,
    description,
    placeholder = "Type your prompt here...",
    buttonText = "Generate",
    icon: Icon = Sparkles
}) {
    const [prompt, setPrompt] = useState("");

    // Reset prompt when opening
    useEffect(() => {
        if (isOpen) {
            setPrompt("");
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => { document.body.style.overflow = "unset"; };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!prompt.trim()) return;
        onSubmit(prompt);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                    {/* Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-md"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden relative z-10 border border-border/50"
                    >
                        <form onSubmit={handleSubmit}>
                            <div className="p-8">
                                <div className="flex justify-between items-start mb-6">
                                    <div className="p-4 bg-primary/10 text-primary rounded-2xl">
                                        <Icon className="h-6 w-6" />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="p-2 hover:bg-muted rounded-full transition-colors"
                                    >
                                        <X className="h-5 w-5 text-muted-foreground" />
                                    </button>
                                </div>

                                <h3 className="text-3xl font-black text-foreground tracking-tight mb-2">
                                    {title}
                                </h3>
                                <p className="text-muted-foreground font-medium leading-relaxed mb-8">
                                    {description}
                                </p>

                                <div className="space-y-4">
                                    <textarea
                                        autoFocus
                                        value={prompt}
                                        onChange={(e) => setPrompt(e.target.value)}
                                        placeholder={placeholder}
                                        className="w-full p-4 border-2 border-border/50 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all min-h-[120px] resize-none font-medium text-foreground placeholder:text-muted-foreground/50"
                                    />
                                    <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground/60 uppercase tracking-widest px-2">
                                        <Wand2 size={12} />
                                        AI will generate content based on your prompt
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-6 bg-muted/30 border-t border-border/50">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex-1 px-6 py-4 rounded-2xl font-bold text-sm text-muted-foreground hover:bg-white hover:text-foreground transition-all uppercase tracking-widest"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!prompt.trim()}
                                    className="flex-1 px-6 py-4 rounded-2xl font-black text-sm text-white bg-primary shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 disabled:shadow-none transition-all uppercase tracking-widest flex items-center justify-center gap-2"
                                >
                                    <Sparkles size={16} />
                                    {buttonText}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
