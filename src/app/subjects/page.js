'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Layers, Search, Sparkles, ArrowRight } from 'lucide-react';
import { slugify } from '@/lib/seoSitemap';
import { useQuiz } from '@/context/QuizContext';

export default function SubjectsPage() {
  const { allQuestions, publishedSubjects } = useQuiz();
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const activeSearch = (appliedQuery || query).trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return publishedSubjects.map((subj) => {
      const cat = subj.name;
      const subs = (subj.topics || []).map((t) => (typeof t === 'string' ? t : t.name));
      const matchingSubs = activeSearch
        ? subs.filter((s) => s.toLowerCase().includes(activeSearch) || cat.toLowerCase().includes(activeSearch))
        : subs;

      const catQuestions = allQuestions.filter((q) => {
        if (q.mainCategory !== cat && q.subject !== cat) return false;
        if (!activeSearch) return true;
        const blob = `${q.question} ${q.subCategory} ${q.subject} ${q.explanation || ''}`.toLowerCase();
        return blob.includes(activeSearch) || cat.toLowerCase().includes(activeSearch);
      });

      const matchesCategory = !activeSearch || cat.toLowerCase().includes(activeSearch) || matchingSubs.length > 0 || catQuestions.length > 0;
      if (!matchesCategory) return null;

      return {
        name: cat,
        icon: subj.icon,
        subcategories: matchingSubs.length > 0 ? matchingSubs : subs,
        questionCount: catQuestions.length,
        subCounts: Object.fromEntries(
          subs.map((sc) => [
            sc,
            allQuestions.filter((q) => (q.mainCategory === cat || q.subject === cat) && (q.subCategory === sc || q.subject === sc)).length,
          ])
        ),
      };
    }).filter(Boolean);
  }, [allQuestions, publishedSubjects, activeSearch]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setAppliedQuery(query);
  }

  return (
    <section style={{ padding: '44px 0 72px' }}>
      <div className="container">
        <div className="quiz-card" style={{ marginBottom: 26 }}>
          <div className="hero-badge" style={{ marginBottom: 10 }}>
            <Layers size={14} />
            <span>Complete Subjects &amp; Topics Directory</span>
          </div>
          <h1 style={{ fontSize: '2rem', color: 'var(--text-strong)', marginBottom: 8 }}>
            Explore All Subjects, Topics &amp; Subcategories
          </h1>
          <p style={{ color: 'var(--text-body)', marginBottom: 18 }}>
            Browse all {publishedSubjects.length} subjects and subcategories across Core GK, Current Affairs, State Special GK, Reasoning, Banking, Teaching, Engineering, and Interview Prep.
          </p>

          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="filter-input"
              placeholder="Search subjects, topics (e.g. Current Affairs, National, Odia, Sanskrit, Algebra)..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value) setAppliedQuery('');
              }}
              style={{ flex: '1 1 260px' }}
              aria-label="Search subjects and topics"
            />
            <button type="submit" className="btn btn-primary">
              <Search size={16} /> Search
            </button>
          </form>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="quiz-card" style={{ textAlign: 'center', padding: 40 }}>
            <h2 style={{ color: 'var(--text-strong)', marginBottom: 8 }}>No Matching Subjects or Topics</h2>
            <p style={{ color: 'var(--muted)', marginBottom: 16 }}>
              Try searching for Current Affairs, Literature, Mathematics, Science, or clear your search filter.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setQuery('');
                setAppliedQuery('');
              }}
            >
              Show All
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 20 }}>
            {filteredCategories.map((cat) => (
              <div key={cat.name} className="quiz-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <h2 style={{ fontSize: '1.22rem', color: 'var(--text-strong)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{cat.icon || '📘'}</span>
                      <span>{cat.name}</span>
                    </h2>
                    <span className="q-pill subj">{cat.questionCount} MCQs</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {cat.subcategories.map((sub) => (
                      <Link
                        key={sub}
                        href={`/practice/?category=${encodeURIComponent(cat.name)}&topic=${encodeURIComponent(sub)}#quiz-arena`}
                        className="cat-chip"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}
                      >
                        <BookOpen size={13} />
                        <span>{sub}</span>
                        <span style={{ opacity: 0.72 }}>({cat.subCounts[sub] || 0})</span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <Link
                    href={`/subjects/${slugify(cat.name)}/`}
                    style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--blue-accent)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Sparkles size={14} /> {cat.name} Study Guide &amp; MCQs <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
