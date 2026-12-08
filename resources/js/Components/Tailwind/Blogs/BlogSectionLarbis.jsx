import React, { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import TextWithHighlight from "../../../Utils/TextWithHighlight";
import PostsRest from "../../../Actions/PostsRest";
import BlogCardLarbis from "./Components/BlogCardLarbis";

const postsRest = new PostsRest();

const BlogSectionLarbis = ({ data = {}, items = [] }) => {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter project posts from passed items if present
    const preloadedProjects = useMemo(() => {
        if (!Array.isArray(items)) return [];
        return items.filter((p) => p && (p.is_project === true || p.is_project == 1));
    }, [items]);

    // Fetch posts marked as is_project from the database API
    useEffect(() => {
        let isMounted = true;

        if (preloadedProjects.length >= 3) {
            setPosts(preloadedProjects);
            setLoading(false);
            return;
        }

        const fetchProjectPosts = async () => {
            try {
                const params = {
                    filter: [
                        ["status", "=", true],
                        ["is_project", "=", true],
                    ],
                    sort: [
                        { selector: "post_date", desc: true },
                        { selector: "created_at", desc: true },
                    ],
                    with: "category",
                    take: 6,
                    skip: 0,
                };
                const res = await postsRest.paginate(params);
                if (isMounted) {
                    const fetchedList = Array.isArray(res?.data) ? res.data : [];
                    if (fetchedList.length > 0) {
                        setPosts(fetchedList);
                    } else if (preloadedProjects.length > 0) {
                        setPosts(preloadedProjects);
                    }
                    setLoading(false);
                }
            } catch (err) {
                console.error("Error fetching project posts:", err);
                if (isMounted) {
                    if (preloadedProjects.length > 0) setPosts(preloadedProjects);
                    setLoading(false);
                }
            }
        };

        fetchProjectPosts();

        return () => {
            isMounted = false;
        };
    }, [preloadedProjects]);

    // Fallbacks matching the exact design image when no DB posts exist
    const defaultProjectPosts = useMemo(
        () => [
            {
                id: "def-project-1",
                slug: "nuestro-proyecto-salvador",
                name: "Our Sucess Stories Real People work with us",
                image: "larbis_project_salvador.jpg",
                category: { name: "Valores" },
            },
            {
                id: "def-project-2",
                slug: "nuestro-proyecto-franklin",
                name: "Our Sucess Stories Real People work with us",
                image: "larbis_project_franklin.jpg",
                category: { name: "Valores" },
            },
            {
                id: "def-project-3",
                slug: "nuestro-proyecto-equipo",
                name: "Our Sucess Stories Real People work with us",
                image: "larbis_project_team.jpg",
                category: { name: "Valores" },
            },
        ],
        []
    );

    const displayPosts = useMemo(() => {
        if (posts.length > 0) {
            return posts.slice(0, 3);
        }
        return defaultProjectPosts;
    }, [posts, defaultProjectPosts]);

    // Framer motion variants
    const fadeInUp = {
        hidden: { opacity: 0, y: 24 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
        },
    };

    const staggerContainer = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.12,
                delayChildren: 0.1,
            },
        },
    };

    return (
        <section
            id={data?.element_id || "proyectos-larbis"}
            className={`w-full py-10 sm:py-14 md:py-20 lg:py-24 font-sans text-neutral-800 antialiased ${
                data?.class_section || ""
            }`}
        >
            <div className="max-w-[1400px] 3xl:max-w-[1600px] mx-auto px-[5%]">
                {/* 
                    Main Container Card with Warm Gold/Caramel to Charcoal Gradient 
                */}
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    variants={staggerContainer}
                    className="relative w-full rounded-[2.5rem] sm:rounded-[3rem] p-7 sm:p-10 md:p-12 lg:p-16 text-white overflow-hidden shadow-xl"
                    style={{
                        background:
                            "linear-gradient(135deg, #c49144 0%, #7d6b54 34%, #3a3b41 70%, #26292f 100%)",
                    }}
                >
                    {/* Header: Badge + Title + CTA Button */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-8">
                        <div className="max-w-xl">
                            {/* Outline pill badge: Proyectos */}
                            <motion.div variants={fadeInUp} className="mb-4 sm:mb-5">
                                <span className="inline-flex items-center justify-center px-5 py-1.5 rounded-full border border-white/70 text-white text-xs sm:text-sm font-medium bg-transparent shadow-sm">
                                    {data?.badge_text || "Proyectos"}
                                </span>
                            </motion.div>

                            {/* Section Title */}
                            <motion.h2
                                variants={fadeInUp}
                                className={`text-2xl sm:text-3xl md:text-4xl lg:text-[40px] font-bold text-white leading-tight tracking-tight ${
                                    data?.class_title || ""
                                }`}
                            >
                                <TextWithHighlight
                                    text={
                                        data?.title ||
                                        "Historias de éxito de quienes ya viven el confort"
                                    }
                                />
                            </motion.h2>
                        </div>

                        {/* Top-Right "Ver más →" Button */}
                        <motion.div
                            variants={fadeInUp}
                            className="self-start md:self-end mt-2 md:mt-0"
                        >
                            <a
                                href={data?.button_link || "/explorar"}
                                className="inline-flex items-center justify-center gap-1.5 px-7 py-2.5 rounded-full bg-[#D4A359] hover:bg-[#c49247] text-white text-sm sm:text-base font-medium shadow-sm hover:shadow-md transition-all duration-200 active:scale-95"
                            >
                                <span>{data?.button_text || "Ver más"}</span>
                                <span aria-hidden="true" className="text-lg leading-none">
                                    &rarr;
                                </span>
                            </a>
                        </motion.div>
                    </div>

                    {/* 3 Project Cards Grid */}
                    <motion.div
                        variants={staggerContainer}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 mt-8 sm:mt-10 md:mt-12"
                    >
                        {displayPosts.map((post, idx) => (
                            <BlogCardLarbis key={post.id || idx} post={post} index={idx} />
                        ))}
                    </motion.div>
                </motion.div>
            </div>
        </section>
    );
};

export default BlogSectionLarbis;