
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../services/supabaseClient";
import { useNavigate } from "react-router-dom";
import { Upload, X } from "lucide-react";
import { useToast } from "../../context/ToastContext";

export default function CreateMagazine() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [coverImage, setCoverImage] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleImageChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setCoverImage(URL.createObjectURL(file));
        }
    };

    const uploadCover = async () => {
        if (!imageFile) return null;
        try {
            setUploading(true);
            const fileExt = imageFile.name.split(".").pop();
            const fileName = `mag_${Math.random()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("post-covers")
                .upload(filePath, imageFile);

            if (uploadError) throw uploadError;

            const { data } = supabase.storage
                .from("post-covers")
                .getPublicUrl(filePath);

            return data.publicUrl;
        } catch (error) {
            showToast(`Error uploading cover: ${error.message}`, "error");
            return null;
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!title || !description) {
            showToast("Please fill in all fields", "info");
            return;
        }

        try {
            setLoading(true);
            let uploadedImageUrl = null;

            if (imageFile) {
                uploadedImageUrl = await uploadCover();
                if (!uploadedImageUrl && imageFile) return; // Stop if upload failed
            }

            const { data, error } = await supabase
                .from("magazines")
                .insert({
                    title,
                    description,
                    editor_id: user.id,
                    cover_image: uploadedImageUrl,
                    status: "draft",
                })
                .select()
                .single();

            if (error) throw error;

            navigate(`/magazine/${data.id}/dashboard`);
        } catch (error) {
            showToast(`Error creating magazine: ${error.message}`, "error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold">Start Your Magazine</h1>
            <p className="text-muted-foreground">
                Become an editor! Create a magazine and invite others to write for you.
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <label className="text-sm font-medium">Magazine Title</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full p-2 border rounded-md"
                        placeholder="e.g. The Weekly Tech"
                        required
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Description</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full p-2 border rounded-md min-h-[100px]"
                        placeholder="What is your magazine about?"
                        required
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Cover Image</label>
                    <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/50 transition-colors relative">
                        {coverImage ? (
                            <div className="relative">
                                <img
                                    src={coverImage}
                                    alt="Cover"
                                    className="max-h-48 mx-auto rounded-md object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCoverImage(null);
                                        setImageFile(null);
                                    }}
                                    className="absolute top-2 right-2 p-1 bg-destructive text-destructive-foreground rounded-full"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ) : (
                            <label className="cursor-pointer block">
                                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                                <span className="text-sm text-muted-foreground">
                                    Upload Magazine Cover
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-4">
                    <button
                        type="button"
                        onClick={() => navigate("/my-magazines")}
                        className="px-4 py-2 border rounded-md hover:bg-muted"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading || uploading}
                        className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
                    >
                        {loading ? "Creating..." : "Create Magazine"}
                    </button>
                </div>
            </form>
        </div>
    );
}
