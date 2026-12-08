import React from "react";
import { motion } from "framer-motion";

const BlogCardLarbis = ({ post, index = 0 }) => {
    if (!post) return null;

    const imageUrl = post.image
        ? (post.image.startsWith("http") || post.image.startsWith("/")
            ? post.image
            : `/storage/images/post/${post.image}`)
        : "/storage/images/post/larbis_project_salvador.jpg";

    const categoryName = post.category?.name || "Valores";
    const postSlug = post.slug || post.id || "#";
    const postTitle = post.name || post.title || "Our Sucess Stories Real People work with us";

    return (
        <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: index * 0.12 }}
            className="group relative w-full h-[320px] sm:h-[360px] md:h-[380px] lg:h-[400px] rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 bg-neutral-900 cursor-pointer"
        >
            <a href={`/post/${postSlug}`} className="block w-full h-full relative">
                {/* Background Image with smooth zoom on hover */}
                <img
                    src={imageUrl}
                    alt={postTitle}
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/api/cover/thumbnail/null";
                    }}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                    loading="lazy"
                />

                {/* Gradient Overlay for high-contrast legibility */}
                <div
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent transition-opacity duration-300 group-hover:from-black/90"
                    aria-hidden="true"
                />

                {/* Card Content at bottom left */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 lg:p-7 flex flex-col items-start justify-end z-10">
                    {/* Frosted category / value pill */}
                    <span className="inline-block px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-white/95 text-[11px] sm:text-xs font-medium border border-white/25 shadow-sm mb-2.5 transition-transform duration-300 group-hover:scale-105">
                        {categoryName}
                    </span>

                    {/* Post Title */}
                    <h3 className="text-white font-bold text-sm sm:text-base lg:text-lg leading-snug tracking-tight line-clamp-2 drop-shadow-sm group-hover:text-amber-100 transition-colors duration-300">
                        {postTitle}
                    </h3>
                </div>
            </a>
        </motion.article>
    );
};

export default BlogCardLarbis;

