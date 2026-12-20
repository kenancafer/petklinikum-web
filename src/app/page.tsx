import { AnnouncementBar } from '@/components/site/AnnouncementBar';
import { Contact } from '@/components/site/Contact';
import { Footer } from '@/components/site/Footer';
import { Gallery } from '@/components/site/Gallery';
import { Header } from '@/components/site/Header';
import { Hero } from '@/components/site/Hero';
import { Services } from '@/components/site/Services';
import { getSiteContent } from '@/lib/content/getSiteContent';
import { buildVeterinaryJsonLd } from '@/lib/seo/jsonLd';
import { siteUrl } from '@/lib/siteUrl';

export const revalidate = 86400;

export default async function Home() {
  const content = await getSiteContent();
  const jsonLd = JSON.stringify(buildVeterinaryJsonLd(content, new Date(), siteUrl())).replace(/</g, '\\u003c');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <AnnouncementBar announcements={content.announcements} />
      <Header phoneE164={content.settings.phoneE164} hasGallery={content.gallery.length > 0} />
      <main>
        <Hero content={content} />
        <Services groups={content.groups} />
        <Gallery images={content.gallery} />
        <Contact content={content} />
      </main>
      <Footer clinicName={content.settings.clinicName} />
    </>
  );
}
