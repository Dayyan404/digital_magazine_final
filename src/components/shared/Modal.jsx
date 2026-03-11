import { AnimatePresence, motion } from "framer-motion";
import { X, AlertTriangle } from "lucide-react";
import { useEffect } from "react";

export default function Modal({ isOpen, onClose, onConfirm, title, message, confirmText = "Confirm", type = "danger" }) {
    // Prevent scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => { document.body.style.overflow = "unset"; };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                    {/* Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden relative z-10 border border-border/50"
                    >
                        <div className="p-8">
                            <div className="flex justify-between items-start mb-6">
                                <div className={`p-4 rounded-2xl ${type === 'danger' ? 'bg-red-50 text-red-600' : 'bg-primary/10 text-primary'}`}>
                                    <AlertTriangle className="h-6 w-6" />
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-2 hover:bg-muted rounded-full transition-colors"
                                >
                                    <X className="h-5 w-5 text-muted-foreground" />
                                </button>
                            </div>

                            <h3 className="text-2xl font-black text-foreground tracking-tight mb-2">
                                {title}
                            </h3>
                            <p className="text-muted-foreground font-medium leading-relaxed">
                                {message}
                            </p>
                        </div>

                        <div className="flex items-center gap-3 p-6 bg-muted/30 border-t border-border/50">
                            <button
                                onClick={onClose}
                                className="flex-1 px-6 py-3.5 rounded-2xl font-bold text-sm text-muted-foreground hover:bg-white hover:text-foreground transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    onConfirm();
                                    onClose();
                                }}
                                className={`flex-1 px-6 py-3.5 rounded-2xl font-black text-sm text-white transition-all shadow-lg
                  ${type === 'danger' ? 'bg-red-600 shadow-red-200 hover:bg-red-700' : 'bg-primary shadow-primary/20 hover:opacity-90'}
                `}
                            >
                                {confirmText}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
