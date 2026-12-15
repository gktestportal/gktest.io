import React from 'react';
import { INITIAL_QUESTIONS } from '@/data/questions';
import McqPracticeBox from '@/components/McqPracticeBox';

export function generateStaticParams() {
  return INITIAL_QUESTIONS.map((q) => ({ id: q.id }));
}

function resolveQuestion(id) {
  const q = INITIAL_QUESTIONS.find((item) => item.id === id) || INITIAL_QUESTIONS[0];
  return {
    ...q,
    mainCategory: q.mainCategory || 'General Knowledge',
    subCategory: q.subCategory || q.subject,
  };
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const q = resolveQuestion(id);
  const shortQ = q.question.length > 110 ? q.question.slice(0, 107) + '...' : q.question;
  return {
    title: `${shortQ} — GK India Academy`,
    description: `${q.subCategory || q.subject} MCQ (${q.difficulty}): ${q.question} Practice with instant answer and explanation on GK India Academy.`,
    alternates: { canonical: `https://gktest.io/mcq/${id}/` },
  };
}

export default async function McqDetailPage({ params }) {
  const { id } = await params;
  const q = resolveQuestion(id);

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container" style={{ maxWidth: 880 }}>
        <McqPracticeBox question={q} />
      </div>
    </section>
  );
}
