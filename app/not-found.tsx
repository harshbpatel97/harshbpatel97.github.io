import Link from 'next/link';
import { Header } from '@/components/Header';
import { getContent } from '@/lib/site';

export async function generateMetadata() {
  const { title } = (await getContent()).site.notFound;
  return { title };
}

export default async function NotFound() {
  const {
    site: { labels, resume, notFound },
    home,
  } = await getContent();
  return (
    <>
      <Header labels={labels} sections={home.sections} resume={resume} />
      <main id="main">
        <section className="lost wrap">
          <div className="gap" aria-hidden="true">
            <i />
          </div>
          <h1>{notFound.title}</h1>
          <p className="tagline">{notFound.text}</p>
          <Link className="btn" href="/">
            {notFound.button}
          </Link>
        </section>
      </main>
    </>
  );
}
