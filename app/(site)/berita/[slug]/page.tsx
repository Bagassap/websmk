import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, Eye } from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import PageHero from '@/components/PageHero';
import PostGallery from '@/components/PostGallery';
import SchoolImage from '@/components/SchoolImage';
import Sidebar from '@/components/Sidebar';
import ViewBeacon from '@/components/ViewBeacon';
import { getPost, getSite } from '@/lib/data';
import { firstImage, fixContentLinks, fmtDate, isoDate, ogImage } from '@/lib/format';
import ShareButtons from '@/components/ShareButtons';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) return { title: 'Halaman tidak ditemukan' };
  const { post } = data;
  const site = await getSite();
  const description = post.seo_description || post.excerpt;
  const url = `/berita/${post.slug}`;
  return {
    title: post.seo_title || post.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article', url, siteName: site.site_name, locale: 'id_ID', title: post.title, description,
      publishedTime: isoDate(post.published_at), modifiedTime: isoDate(post.updated_at),
      images: [ogImage(post.image ? `/uploads/${post.image}` : firstImage(post.content_html), post.image_alt || post.title)],
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data) notFound();
  const { post, related, photos } = data;
  return (
    <>
      <PageHero title={post.title} eyebrow="Berita Sekolah" crumbs={[{ label: 'Berita', href: '/berita' }]}>
        <p className="post-meta" data-reveal="up" style={{ '--d': '220ms' }}>
          <span><Calendar size={16} aria-hidden="true" /><time dateTime={isoDate(post.published_at)}>{fmtDate(post.published_at)}</time></span>
          <span><Eye size={16} aria-hidden="true" />Dibaca {post.views.toLocaleString('id-ID')} kali</span>
        </p>
      </PageHero>
      <div className="wrap detail-layout">
        <article className="article">
          {post.image && <div className="article-figure" data-reveal="zoom"><SchoolImage src={`/uploads/${post.image}`} alt={post.image_alt || post.title} sizes="(max-width:1024px) 100vw, 860px" priority /></div>}
          <div className="prose" dangerouslySetInnerHTML={{ __html: fixContentLinks(post.content_html) }} />
          <PostGallery title={post.title} photos={photos.map((p) => ({ src: `/uploads/${p.path}`, alt: p.alt }))} />
          <ShareButtons path={`/berita/${post.slug}`} title={post.title} />
        </article>
        <Sidebar currentPost={post.slug} />
      </div>
      {related.length > 0 && (
        <section className="section tint"><div className="wrap">
          <div className="section-head"><p className="kicker" data-reveal="up"><span />Baca Juga</p><h2 data-reveal="up">Berita <em>Lainnya</em></h2></div>
          <div className="grid" data-stagger="up">{related.map((p) => <NewsCard post={p} key={p.id} />)}</div>
        </div></section>
      )}
      <ViewBeacon slug={post.slug} />
    </>
  );
}
