import Link from "next/link";
import { formatJournalDate, type JournalPostCard } from "@/lib/journal";

export default function JournalCard({ post, featured = false }: { post: JournalPostCard; featured?: boolean }) {
  return (
    <article
      className={
        featured
          ? "flex flex-col gap-3 rounded-[14px] border border-gold border-t-4 border-t-maroon bg-[#FFF8E8] p-5 sm:p-[34px]"
          : "flex flex-col gap-3 rounded-[14px] border border-line border-t-[3px] border-t-[#B8893A] bg-card p-[18px] sm:p-[26px]"
      }
    >
      <div className="flex items-center justify-between gap-2.5">
        <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#8A5A12]">{post.category.name}</span>
        <time dateTime={post.publishedAt} className="shrink-0 text-[13px] text-inkSoft">
          {formatJournalDate(post.publishedAt)}
        </time>
      </div>
      {featured && (
        <span className="self-start rounded-full bg-maroon px-3 py-[5px] text-xs font-bold text-white">LATEST</span>
      )}
      <h2
        className={`font-marcellus leading-[1.3] text-maroonDeep ${
          featured ? "text-2xl sm:text-[34px]" : "text-xl sm:text-[23px]"
        }`}
      >
        {post.title}
      </h2>
      <p className="grow leading-relaxed text-inkSoft">{post.summary}</p>
      <Link href={`/journal/${post.slug}`} className="font-bold text-maroon hover:text-maroonDeep">
        Read article
      </Link>
    </article>
  );
}
