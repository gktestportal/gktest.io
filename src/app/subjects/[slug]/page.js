import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react';
import { INITIAL_QUESTIONS } from '@/data/questions';
import { DEFAULT_UNIFIED_SUBJECTS, INITIAL_PREMIUM_QUESTIONS } from '@/data/premiumResources';
import { STATE_AND_EXAM_QUESTIONS } from '@/data/stateAndExamQuestions';
import { slugify } from '@/lib/seoSitemap';

const ALL_STARTER_QUESTIONS = [
  ...INITIAL_QUESTIONS,
  ...INITIAL_PREMIUM_QUESTIONS,
  ...STATE_AND_EXAM_QUESTIONS,
];

export function generateStaticParams() {
  return DEFAULT_UNIFIED_SUBJECTS.map((s) => ({ slug: slugify(s.name) }));
}

function findSubjectBySlug(slug) {
  return DEFAULT_UNIFIED_SUBJECTS.find((s) => slugify(s.name) === slug) || DEFAULT_UNIFIED_SUBJECTS[0];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const subj = findSubjectBySlug(slug);
  const subs = (subj.topics || []).map((t) => (typeof t === 'string' ? t : t.name));
  return {
    title: `${subj.name} MCQs, Study Notes & Topics — GK India Academy`,
    description: `Practice exam-oriented ${subj.name} Multiple Choice Questions across ${subs.join(', ')} with explanations on GK India Academy.`,
    alternates: { canonical: `https://gktest.io/subjects/${slug}/` },
  };
}

export default async function SubjectDetailPage({ params }) {
  const { slug } = await params;
  const subj = findSubjectBySlug(slug);
  const catName = subj.name;
  const subs = (subj.topics || []).map((t) => (typeof t === 'string' ? t : t.name));
  const relatedQuestions = ALL_STARTER_QUESTIONS.filter(
    (q) => (q.mainCategory || '') === catName || subs.includes(q.subCategory || q.subject)
  );

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="quiz-card" style={{ marginBottom: 24 }}>
          <div className="hero-badge" style={{ marginBottom: 12 }}>
            <Sparkles size={14} />
            <span>{subj.icon} Subject Study Guide</span>
          </div>
          <h1 style={{ fontSize: '2rem', color: 'var(--text-strong)', marginBottom: 10 }}>{catName}</h1>
          <p style={{ color: 'var(--text-body)', marginBottom: 18 }}>
            {subj.description || `Explore structured topics and practice Multiple Choice Questions for ${catName}.`}
          </p>

          <h2 style={{ fontSize: '1.05rem', color: 'var(--text-strong)', marginBottom: 10 }}>
            Topics &amp; Subcategories Covered
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {subs.map((sub) => (
              <Link
                key={sub}
                href={`/practice/?category=${encodeURIComponent(catName)}&topic=${encodeURIComponent(sub)}#quiz-arena`}
                className="cat-chip"
              >
                <BookOpen size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {sub}
              </Link>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href={`/practice/?category=${encodeURIComponent(catName)}#quiz-arena`} className="btn btn-primary">
              Practice {catName}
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
              Practice interactive questions for {catName} in the Practice Arena.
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
