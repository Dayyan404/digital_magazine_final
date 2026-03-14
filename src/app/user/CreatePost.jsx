import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../services/supabaseClient";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, X, Wand2, Sparkles, Image as ImageIcon } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import PromptModal from "../../components/shared/PromptModal";

export default function CreatePost() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  const { showToast } = useToast();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState("article");
  const [coverImage, setCoverImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [generatingTitle, setGeneratingTitle] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [magazines, setMagazines] = useState([]);
  const [selectedMagazine, setSelectedMagazine] = useState("");
  const [isAIProcessing, setIsAIProcessing] = useState(false);

  // Fetch magazines (Published + My Drafts)
  useEffect(() => {
    const fetchMagazines = async () => {
      if (!user) return;

      const { data } = await supabase
        .from('magazines')
        .select('id, title, status, editor_id')
        .or(`status.eq.published,editor_id.eq.${user.id}`); // Fetch published OR my magazines (including drafts)

      setMagazines(data || []);
    };
    fetchMagazines();
  }, [user]);

  // Fetch post data if editing
  useEffect(() => {
    if (!id || !user) return;

    const fetchPost = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("posts")
          .select("*")
          .eq("id", id)
          .eq("author_id", user.id)
          .single();

        if (error) throw error;

        if (data) {
          setTitle(data.title || "");
          setContent(data.content || "");
          setPostType(data.type || "article");
          if (data.cover_image) {
            setCoverImage(data.cover_image);
          }
          if (data.magazine_id) {
            setSelectedMagazine(data.magazine_id);
          }
        }
      } catch (err) {
        showToast("Error loading post: " + err.message, "error");
        navigate("/my-posts");
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [id, user, navigate, showToast]);

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setCoverImage(URL.createObjectURL(file));
    }
  };


  const [isTitleModalOpen, setIsTitleModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);

  // Helper: Extract a natural topic phrase
  const getTopicPhrase = (text) => {
    if (!text) return "";
    const cleanText = text.replace(/[\r\n]+/g, " ").trim();
    const firstSentence = cleanText.split(/[.!?]/)[0];
    if (firstSentence.length < 50) return firstSentence;
    return firstSentence.split(/\s+/).slice(0, 6).join(" ");
  };

  // Helper: Get a short summary for image prompt (first 15 words)
  const getContentSummary = (text) => {
    if (!text) return "abstract art";
    const cleanText = text.replace(/[\r\n]+/g, " ");
    return cleanText.split(/\s+/).slice(0, 15).join(" ");
  };

  // ─── AI text helper — Gemini primary, Pollinations fallback ──────────────────
  const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY;
  const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`;
  const JUNK_MARKERS = ["pollinations legacy", "being deprecated", "⚠️"];
  const isJunk = (t) => JUNK_MARKERS.some((kw) => t.toLowerCase().includes(kw.toLowerCase()));

  const callAI = async (systemPrompt, userContent, timeoutMs = 20000) => {
    // ── 1. Gemini ────────────────────────────────────────────────────────────
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const res = await fetch(GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\n${userContent}` }] }],
          generationConfig: { temperature: 0.8, maxOutputTokens: 2048 },
        }),
      });
      clearTimeout(t);
      if (res.ok) {
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text && text.length > 4) return text;
      }
    } catch (_) { /* fall through */ }

    // ── 2. Pollinations fallback ─────────────────────────────────────────────
    try {
      const ctrl2 = new AbortController();
      const t2 = setTimeout(() => ctrl2.abort(), timeoutMs);
      const res2 = await fetch("https://text.pollinations.ai/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl2.signal,
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent },
          ],
          model: "openai", seed: Math.floor(Math.random() * 9999), private: true,
        }),
      });
      clearTimeout(t2);
      if (res2.ok) {
        const text2 = await res2.text();
        if (text2 && text2.length > 4 && !isJunk(text2)) return text2.trim();
      }
    } catch (_) { /* fall through */ }

    // ── 3. Pollinations GET fallback ─────────────────────────────────────────
    const combined = encodeURIComponent(`${systemPrompt}\n\n${userContent}`);
    const ctrl3 = new AbortController();
    const t3 = setTimeout(() => ctrl3.abort(), timeoutMs);
    const res3 = await fetch(`https://text.pollinations.ai/${combined}?model=openai&private=true`, { signal: ctrl3.signal });
    clearTimeout(t3);
    if (!res3.ok) throw new Error("All AI services are currently unavailable. Please try again.");
    const text3 = await res3.text();
    if (!text3 || text3.length < 4 || isJunk(text3)) throw new Error("AI service temporarily unavailable");
    return text3.trim();
  };



  // ─── AI Title Generator ──────────────────────────────────────────────────
  const generateTitle = async (customPrompt) => {
    setGeneratingTitle(true);
    const contentContext = content ? `based on this content: "${getContentSummary(content)}"` : "";
    const userPrompt = customPrompt ? `Theme: "${customPrompt}"` : "Make it catchy and creative.";
    const system = "You are a professional magazine editor. Generate ONLY one single catchy article title. No quotes, no intro, no explanation — just the title.";
    const user = `${userPrompt} ${contentContext}`.trim();

    try {
      const result = await callAI(system, user, 15000);
      const clean = result.replace(/^["'*#\-]+|["'*#\-]+$/g, "").trim();
      if (clean.length > 3 && clean.length < 120) {
        setTitle(clean);
        showToast("AI: Title generated!");
      } else {
        throw new Error("Invalid title");
      }
    } catch (error) {
      console.warn("AI Title failed, using fallback:", error);
      const topic = customPrompt || getTopicPhrase(content) || "Untitled Story";
      const tc = topic.toLowerCase().split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      const suggestions = [
        `The Mystery of ${tc}`, `Inside ${tc}: A Deep Dive`,
        `Beyond the Horizon: ${tc}`, `The Future of ${tc}`, `${tc}: Unfiltered`,
      ];
      setTitle(suggestions[Math.floor(Math.random() * suggestions.length)]);
      showToast("AI: Generated a structured title (fallback).", "info");
    } finally {
      setGeneratingTitle(false);
    }
  };

  // ─── AI Image Generator (Pollinations with fallbacks) ────────────────────────
  const generateImage = async (customPrompt) => {
    setGeneratingImage(true);
    const summary = customPrompt || getContentSummary(content);
    const tags = summary.toLowerCase().replace(/[^a-z0-9\s]/g, "").split(/\s+/).slice(0, 3).join(",");
    const prompt = encodeURIComponent(summary + " high quality, artistic, digital art, 4k");

    const providers = [
      { name: "Pollinations AI", url: `https://image.pollinations.ai/prompt/${prompt}?nologo=true&seed=${Math.floor(Math.random() * 9999)}&width=800&height=600`, isAI: true },
      { name: "LoremFlickr", url: `https://loremflickr.com/800/600/${tags}`, isAI: false },
      { name: "Picsum", url: `https://picsum.photos/seed/${Date.now()}/800/600`, isAI: false },
    ];

    setTimeout(async () => {
      for (const provider of providers) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 20000);
          const response = await fetch(provider.url, { signal: controller.signal });
          clearTimeout(timer);
          if (!response.ok) throw new Error(`${provider.name} returned ${response.status}`);
          const blob = await response.blob();
          if (!blob.type.startsWith("image/")) throw new Error("Invalid image received");
          const file = new File([blob], "generated-cover.jpg", { type: "image/jpeg" });
          setImageFile(file);
          setCoverImage(URL.createObjectURL(file));
          showToast(`AI: ${provider.isAI ? "Cover art generated!" : "Relevant visual found!"}`);
          setGeneratingImage(false);
          return;
        } catch (err) {
          console.warn(`${provider.name} failed:`, err.message);
        }
      }
      showToast("All image services are busy. Please upload manually.", "error");
      setGeneratingImage(false);
    }, 300);
  };

  // ─── AI Proofread & Rewrite ─────────────────────────────────────────────────
  const handleAIAction = async (action, style = "") => {
    if (!content.trim()) {
      showToast("Please write some content first!", "info");
      return;
    }
    setIsAIProcessing(true);

    const system = action === "proofread"
      ? "You are a professional editor. PROOFREAD the following text for grammar, spelling, and clarity. Fix errors but DO NOT change the style or meaning. Return ONLY the corrected text, no intro, no comments."
      : `You are a creative writer. REWRITE the following text in a ${style} style. Keep the core meaning but transform the tone. Return ONLY the rewritten text, no intro, no comments.`;

    try {
      const result = await callAI(system, content, 30000);
      if (result && result.length > 5) {
        setContent(result);
        showToast(`AI: Content ${action === "proofread" ? "polished" : `rewritten in ${style} style`}!`);
      } else {
        throw new Error("AI returned insufficient content");
      }
    } catch (error) {
      console.error("AI Action failed:", error);
      showToast(`AI: ${error.message}. Please try again.`, "warning");
    } finally {
      setIsAIProcessing(false);
    }
  };

  // ─── Upload helper ────────────────────────────────────────────────────────────
  const withTimeout = (promise, ms) => {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Request timed out")), ms);
      promise.then(v => { clearTimeout(timer); resolve(v); }).catch(r => { clearTimeout(timer); reject(r); });
    });
  };

  const uploadImage = async (attempt = 1) => {
    if (!imageFile) return null;
    try {
      if (attempt === 1) setUploading(true);

      console.log("Upload: Attempt", attempt, "- Pinging DB...");
      // Test connection first with timeout
      try {
        const { error: pingError } = await withTimeout(
          supabase.from('posts').select('id').limit(1),
          20000 // 20s timeout for ping (increased)
        );
        if (pingError) throw new Error("Database connection failed: " + pingError.message);
      } catch (err) {
        if (err.message === "Request timed out") throw new Error("Database Test Timed Out (20s) - Your connection is very slow");
        throw err;
      }
      console.log("Upload: Ping success. Preparing upload...");

      const fileExt = imageFile.name.split(".").pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      console.log("Upload: Starting upload to", filePath);
      let uploadResult;
      try {
        uploadResult = await withTimeout(
          supabase.storage
            .from("post-covers")
            .upload(filePath, imageFile),
          60000 // 60 second timeout for upload (increased)
        );
      } catch (err) {
        if (err.message === "Request timed out") throw new Error("File Upload Timed Out (60s) - Storage Bucket Unreachable or Slow Internet");
        throw err;
      }

      if (uploadResult.error) throw uploadResult.error;
      console.log("Upload: Upload success. Getting URL...");

      const { data } = supabase.storage
        .from("post-covers")
        .getPublicUrl(filePath);

      setUploading(false); // Success! Reset uploading state.
      return data.publicUrl;
    } catch (error) {
      console.error("Upload error details:", {
        message: error.message,
        name: error.name,
        code: error.code
      });
      if (
        (error.name === "AbortError" || error.message?.includes("aborted")) &&
        attempt < 3
      ) {
        console.warn(`Upload attempt ${attempt} failed, retrying...`);
        return uploadImage(attempt + 1);
      }
      showToast(`Error uploading image: ${error.message}`, "error");
      setUploading(false); // Make sure to stop loading if we give up
      return null;
    }
  };

  const handleSubmit = async (e, asDraft = false) => {
    if (e) e.preventDefault();
    if (!title || !content) {
      showToast("Please fill in title and content", "info");
      return;
    }

    try {
      setLoading(true);
      let uploadedImageUrl = coverImage; // Keep existing image if no new one

      if (imageFile) {
        uploadedImageUrl = await uploadImage();
        if (!uploadedImageUrl) return;
      }

      const postStatus = asDraft ? "draft" : (selectedMagazine ? "pending_editor" : "pending");

      const postData = {
        title,
        content,
        type: postType,
        cover_image: uploadedImageUrl,
        author_id: user.id,
        magazine_id: selectedMagazine || null,
        status: postStatus,
      };

      if (isEditing) {
        const { error } = await supabase.from("posts").update(postData).eq("id", id);
        if (error) throw error;
        showToast(`🎉 Success! Your post has been ${asDraft ? 'saved as a draft' : 'resubmitted for review'}.`);
      } else {
        const { error } = await supabase.from("posts").insert(postData);
        if (error) throw error;
        showToast(`🎉 Success! Your post has been ${asDraft ? 'saved as a draft' : 'submitted for review'}.`);
      }

      navigate("/my-posts");
    } catch (error) {
      showToast(`Error ${isEditing ? 'updating' : 'creating'} post: ${error.message}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const [magazineSearch, setMagazineSearch] = useState("");

  const filteredMagazines = magazines.filter(m =>
    m.title.toLowerCase().includes(magazineSearch.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto pb-16 px-4">

      {/* Page Header */}
      <div className="flex items-center justify-between py-8 border-b border-border mb-8">
        <div>
          <h1 className="text-4xl font-black text-foreground tracking-tight">
            {isEditing ? "Edit Post" : "Create a Post"}
          </h1>
          <p className="text-muted-foreground mt-1 font-medium">
            {isEditing ? "Update your story's details." : "Share your story with the world."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/my-posts")}
            className="px-5 py-2.5 border border-border rounded-2xl hover:bg-muted text-foreground font-bold text-sm transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            disabled={loading || uploading}
            className="px-5 py-2.5 bg-secondary text-foreground hover:bg-secondary/80 rounded-2xl font-bold text-sm transition-all shadow-sm disabled:opacity-50"
          >
           Save Draft
           </button>
          <button
            type="button"
            onClick={(e) => handleSubmit(e, false)}
            disabled={loading || uploading}
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-2xl font-black text-sm transition-all shadow-lg shadow-primary/20 hover:opacity-90 disabled:opacity-50 disabled:shadow-none"
          >
            {loading ? "Saving..." : uploading ? "Uploading..." : (isEditing ? "Update Post" : "Submit for Review")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Main Content Column ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Title */}
          <div className="bg-card rounded-3xl border border-border p-6 space-y-3 shadow-sm">
            <div className="flex justify-between items-center">
              <label className="text-sm font-black text-foreground uppercase tracking-widest">Title</label>
              <button
                type="button"
                onClick={() => setIsTitleModalOpen(true)}
                disabled={generatingTitle}
                className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80 bg-primary/5 hover:bg-primary/10 px-3 py-1.5 rounded-full transition-all"
              >
                <Wand2 size={13} />
                {generatingTitle ? "Thinking..." : "AI Suggest"}
              </button>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-4 border-2 border-border/60 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all font-bold text-2xl bg-background text-foreground placeholder:text-muted-foreground/40 outline-none"
              placeholder="Enter a catchy title..."
              required
            />
          </div>

          {/* Content */}
          <div className="bg-card rounded-3xl border border-border p-6 space-y-3 shadow-sm">
            <div className="flex justify-between items-center">
              <label className="text-sm font-black text-foreground uppercase tracking-widest">Content</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAIAction("proofread")}
                  disabled={isAIProcessing || !content}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${isAIProcessing
                    ? "bg-muted text-muted-foreground animate-pulse border-border"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    }`}
                >
                  <Sparkles size={13} />
                  {isAIProcessing ? "AI Working..." : "Proofread"}
                </button>

                <div className="relative group">
                  <button
                    type="button"
                    disabled={isAIProcessing || !content}
                    className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${isAIProcessing || !content
                      ? "bg-muted text-muted-foreground border-border cursor-not-allowed"
                      : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                      }`}
                  >
                    <Wand2 size={13} />
                    Rewrite
                  </button>
                  <div className="absolute right-0 top-full mt-2 w-44 bg-white border border-border shadow-2xl rounded-2xl overflow-hidden hidden group-hover:block z-50">
                    {['Professional', 'Poetic', 'Casual', 'Dramatic'].map(style => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => handleAIAction("rewrite", style)}
                        className="block w-full text-left px-5 py-3 text-sm font-bold hover:bg-muted transition-colors text-foreground"
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-4 py-4 border-2 border-border/60 rounded-2xl min-h-[480px] focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all text-base leading-relaxed resize-y bg-background text-foreground placeholder:text-muted-foreground/40 outline-none"
              placeholder="Start writing your masterpiece..."
              required
            />
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-5">

          {/* Post Type */}
          <div className="bg-card rounded-3xl border border-border p-6 shadow-sm space-y-4">
            <label className="text-sm font-black text-foreground uppercase tracking-widest">Post Type</label>
            <div className="grid grid-cols-2 gap-2">
              {['article', 'poem', 'drawing', 'story', 'news'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPostType(type)}
                  className={`py-2.5 text-sm font-bold rounded-2xl capitalize transition-all ${postType === type
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                    : "bg-secondary text-foreground hover:bg-secondary/70 border border-border"
                    }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Cover Image */}
          <div className="bg-card rounded-3xl border border-border p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-black text-foreground uppercase tracking-widest">Cover Image</label>
              <button
                type="button"
                onClick={() => setIsImageModalOpen(true)}
                disabled={generatingImage}
                className="flex items-center gap-1.5 text-xs font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-full transition-all"
              >
                <Sparkles size={13} />
                {generatingImage ? "Creating..." : "AI Art"}
              </button>
            </div>

            <div className="relative border-2 border-dashed border-border rounded-2xl min-h-[140px] flex items-center justify-center hover:border-primary/50 hover:bg-muted/30 transition-all group overflow-hidden">
              {generatingImage && (
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 gap-2">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  <span className="text-xs font-bold text-muted-foreground">Generating...</span>
                </div>
              )}
              {coverImage ? (
                <div className="relative w-full">
                  <img src={coverImage} alt="Cover" className="w-full max-h-48 object-cover rounded-2xl" />
                  <button
                    type="button"
                    onClick={() => { setCoverImage(null); setImageFile(null); }}
                    className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full shadow-md hover:bg-red-50 text-red-600 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center gap-2 py-6 w-full">
                  <div className="w-11 h-11 bg-secondary rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-bold text-foreground">Click to upload</span>
                  <span className="text-xs text-muted-foreground">PNG, JPG, GIF, SVG</span>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* Magazine Selector */}
          <div className="bg-card rounded-3xl border border-border p-6 shadow-sm space-y-4">
            <label className="text-sm font-black text-foreground uppercase tracking-widest">Submit to Magazine</label>
            <input
              type="text"
              placeholder="Search magazines..."
              value={magazineSearch}
              onChange={(e) => setMagazineSearch(e.target.value)}
              className="w-full px-3 py-2.5 text-sm border border-border rounded-2xl bg-background focus:border-primary focus:ring-2 focus:ring-primary/10 outline-none transition-all"
            />
            <div className="max-h-52 overflow-y-auto rounded-2xl border border-border bg-background">
              <button
                type="button"
                onClick={() => setSelectedMagazine("")}
                className={`w-full text-left px-4 py-3 text-sm font-bold transition-colors border-b border-border/50 ${selectedMagazine === "" ? "bg-primary/10 text-primary" : "hover:bg-muted text-muted-foreground"
                  }`}
              >
                — Global Public Feed
              </button>
              {filteredMagazines.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMagazine(m.id)}
                  className={`w-full text-left px-4 py-3 text-sm font-bold transition-colors flex justify-between items-center border-b border-border/30 last:border-0 ${selectedMagazine === m.id ? "bg-primary/10 text-primary" : "hover:bg-muted text-foreground"
                    }`}
                >
                  <span>{m.title}</span>
                  {m.status === 'draft' && (
                    <span className="text-[9px] font-black bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 uppercase tracking-widest">Draft</span>
                  )}
                </button>
              ))}
              {filteredMagazines.length === 0 && (
                <p className="text-center text-xs text-muted-foreground py-4 font-medium">No magazines found</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              Select a magazine to submit for editor review. Your own draft magazines are also listed.
            </p>
          </div>
        </div>
      </div>

      {/* AI Prompt Modals */}
      <PromptModal
        isOpen={isTitleModalOpen}
        onClose={() => setIsTitleModalOpen(false)}
        onSubmit={generateTitle}
        title="Suggest a Title"
        description="Type a short prompt or keyword, and AI will suggest a catchy title for your post."
        placeholder="e.g. A futuristic city, mysterious forest, personal growth..."
        buttonText="Suggest Title"
        icon={Wand2}
      />

      <PromptModal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        onSubmit={generateImage}
        title="Generate AI Cover"
        description="Describe the scene you want to create. Our AI will turn your words into a stunning cover image."
        placeholder="e.g. A cyberpunk library at midnight with neon lights..."
        buttonText="Generate Art"
        icon={Sparkles}
      />
    </div>
  );
}
