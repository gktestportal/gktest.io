import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react';
import { CATEGORY_TREE, INITIAL_QUESTIONS, MAIN_CATEGORIES } from '@/data/questions';
import { slugify } from '@/lib/seoSitemap';

export function generateStaticParams() {
  return MAIN_CATEGORIES.map((cat) => ({ slug: slugify(cat) }));
}

function findCategoryBySlug(slug) {
  return MAIN_CATEGORIES.find((cat) => slugify(cat) === slug) || MAIN_CATEGORIES[0];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const catName = findCategoryBySlug(slug);
  return {
    title: `${catName} MCQs, Study Notes & Topics — GK India Academy`,
    description: `Practice exam-oriented ${catName} Multiple Choice Questions across ${(CATEGORY_TREE[catName] || []).join(', ')} with explanations on GK India Academy.`,
    alternates: { canonical: `https://gktest.io/subjects/${slug}/` },
  };
}

export default async function SubjectDetailPage({ params }) {
  const { slug } = await params;
  const catName = findCategoryBySlug(slug);
  const subs = CATEGORY_TREE[catName] || [];
  const relatedQuestions = INITIAL_QUESTIONS.filter(
    (q) => (q.mainCategory || '') === catName || subs.includes(q.subCategory || q.subject)
  );

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="quiz-card" style={{ marginBottom: 24 }}>
          <div className="hero-badge" style={{ marginBottom: 12 }}>
            <Sparkles size={14} />
            <span>Subject Study &amp; Practice Guide</span>
          </div>
          <h1 style={{ fontSize: '2rem', color: 'var(--text-strong)', marginBottom: 10 }}>{catName}</h1>
          <p style={{ color: 'var(--text-body)', marginBottom: 18 }}>
            Explore structured topics and practice Multiple Choice Questions for <strong>{catName}</strong> across UPSC, SSC, Railway, Banking, and State PSC exams.
          </p>

          <h2 style={{ fontSize: '1.05rem', color: 'var(--text-strong)', marginBottom: 10 }}>
            Topics &amp; Subcategories Covered
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {subs.map((sub) => (
              <Link
                key={sub}
                href={`/?category=${encodeURIComponent(catName)}&topic=${encodeURIComponent(sub)}#quiz-arena`}
                className="cat-chip"
              >
                <BookOpen size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {sub}
              </Link>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href={`/?category=${encodeURIComponent(catName)}#quiz-arena`} className="btn btn-primary">
              Practice {catName} in Quiz Arena
            </Link>
            <Link href="/subjects/" className="btn btn-secondary">
              <ArrowLeft size={15} /> All Subjects
            </Link>
          </div>
        </div>

        <div className="quiz-card">
          <h2 style={{ fontSize: '1.25rem', color: 'var(--text-strong)', marginBottom: 14 }}>
            Featured {catName} MCQs ({relatedQuestions.length})
          </h2>
          {relatedQuestions.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>
              Practice interactive questions for {catName} in the main Quiz Arena.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {relatedQuestions.map((q) => (
                <Link
                  key={q.id}
                  href={`/mcq/${q.id}/`}
                  style={{
                    display: 'block',
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: 'var(--input-bg)',
                  }}
                >
                  <div className="quiz-badges" style={{ marginBottom: 6 }}>
                    <span className="q-pill subj">{q.subCategory || q.subject}</span>
                    <span className="q-pill diff">{q.difficulty}</span>
                    {q.exam && <span className="q-pill exam">{q.exam}</span>}
                  </div>
                  <div style={{ fontWeight: 700, color: 'var(--text-strong)' }}>{q.question}</div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
