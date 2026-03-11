import { Link } from "react-router-dom";
import { format } from "date-fns";
import PostInteractions from "./PostInteractions";

export default function PostCard({ post, initialStats }) {
    // Helper function to get post image, assuming it's defined elsewhere or will be added.
    // For now, we'll use post.cover_image as a placeholder if getPostImage is not available.
    const getPostImage = (post) => post.cover_image;

    return (
        <div className="group flex flex-col bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
            <Link to={`/posts/${post.id}`} className="block relative">
                {/* Post Image */}
                <div className="aspect-[1/1.414] overflow-hidden relative">
                    {post.cover_image ? (
                        <>
                            <img
                                src={getPostImage(post)}
                                alt={post.title}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                            <div className="absolute top-3 left-3">
                                <span className="px-2 py-1 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider rounded-md border border-white/10 shadow-sm">
                                    {post.type || 'Article'}
                                </span>
                            </div>
                        </>
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground bg-muted font-medium">
                            No Cover Image
                        </div>
                    )}
                </div>

                <div className="absolute top-3 right-3 bg-background/90 backdrop-blur-md px-2.5 py-1 rounded-md text-xs font-bold shadow-sm text-foreground uppercase tracking-wide">
                    {/* This was static 'Article', redundant now? keeping checks */}
                </div>
            </Link>

            <div className="flex flex-col flex-1 p-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium mb-3">
                    <Link to={`/user/${post.author_id}`} className="flex items-center gap-2 bg-secondary text-secondary-foreground pl-1 pr-2 py-0.5 rounded-full hover:bg-secondary/80 transition-colors">
                        <div className="w-5 h-5 rounded-full overflow-hidden bg-muted">
                            {post.author?.avatar_url ? (
                                <img src={post.author.avatar_url} alt={post.author.full_name} className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-primary/10 text-[10px] font-bold text-primary">
                                    {post.author?.full_name?.[0] || "?"}
                                </div>
                            )}
                        </div>
                        <span>{post.author?.full_name || "Unknown Author"}</span>
                    </Link>
                    <span>•</span>
                    <span>{format(new Date(post.created_at), "MMM d, yyyy")}</span>
                </div>

                <Link to={`/posts/${post.id}`} className="block group-hover:text-primary transition-colors mb-2">
                    <h3 className="text-base font-bold line-clamp-2 leading-tight text-foreground">
                        {post.title}
                    </h3>
                </Link>

                <p className="text-muted-foreground text-xs line-clamp-2 leading-relaxed mb-3 flex-1">
                    {post.content.substring(0, 150)}...
                </p>

                <div className="pt-3 border-t border-border mt-auto">
                    <PostInteractions postId={post.id} initialStats={initialStats} />
                </div>
            </div>
        </div >
    );
}
