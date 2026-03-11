import { createContext, useContext, useState, useCallback } from "react";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const ToastContext = createContext(null);

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used within a ToastProvider");
    return context;
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const showToast = useCallback((message, type = "success") => {
        const id = Math.random().toString(36).substring(2, 9);
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 4000);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}
            <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
                <AnimatePresence>
                    {toasts.map((toast) => (
                        <motion.div
                            key={toast.id}
                            initial={{ opacity: 0, y: 20, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                            className="pointer-events-auto"
                        >
                            <div className={`
                flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl min-w-[320px] max-w-md
                border bg-white/80 backdrop-blur-xl
                ${toast.type === "success" ? "border-green-100 text-green-800" : ""}
                ${toast.type === "error" ? "border-red-100 text-red-800" : ""}
                ${toast.type === "info" ? "border-blue-100 text-blue-800" : ""}
              `}>
                                <div className={`p-2 rounded-xl
                  ${toast.type === "success" ? "bg-green-100 text-green-600" : ""}
                  ${toast.type === "error" ? "bg-red-100 text-red-600" : ""}
                  ${toast.type === "info" ? "bg-blue-100 text-blue-600" : ""}
                `}>
                                    {toast.type === "success" && <CheckCircle className="h-5 w-5" />}
                                    {toast.type === "error" && <AlertCircle className="h-5 w-5" />}
                                    {toast.type === "info" && <Info className="h-5 w-5" />}
                                </div>
                                <p className="flex-1 text-[14px] font-semibold tracking-tight">{toast.message}</p>
                                <button
                                    onClick={() => removeToast(toast.id)}
                                    className="p-1 hover:bg-black/5 rounded-full transition-colors"
                                >
                                    <X className="h-4 w-4 opacity-50" />
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
};
