'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Layers, Search, Sparkles, ArrowRight } from 'lucide-react';
import { CATEGORY_TREE, MAIN_CATEGORIES } from '@/data/questions';
import { slugify } from '@/lib/seoSitemap';
import { useQuiz } from '@/context/QuizContext';

const SUBJECT_ICONS = {
  'Current Affairs': '📰',
  'Languages & Literature': '📖',
  'Mathematics & Reasoning': '📐',
  'Science & Technology': '🔬',
  'History & Heritage': '🏛️',
  'Geography & Environment': '🌍',
  'Indian Studies & Politics': '🇮🇳',
  'Economics & Finance': '💰',
  'Engineering & Applied Science': '⚙️',
  'Sports & Awards': '🏆',
  'International Studies': '🌐',
  'General Knowledge': '📚',
};

export default function SubjectsPage() {
  const { allQuestions } = useQuiz();
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const activeSearch = (appliedQuery || query).trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    return MAIN_CATEGORIES.map((cat) => {
      const subs = CATEGORY_TREE[cat] || [];
      const matchingSubs = activeSearch
        ? subs.filter((s) => s.toLowerCase().includes(activeSearch) || cat.toLowerCase().includes(activeSearch))
        : subs;

      const catQuestions = allQuestions.filter((q) => {
        if (q.mainCategory !== cat) return false;
        if (!activeSearch) return true;
        const blob = `${q.question} ${q.subCategory} ${q.subject} ${q.explanation || ''}`.toLowerCase();
        return blob.includes(activeSearch) || cat.toLowerCase().includes(activeSearch);
      });

      const matchesCategory = !activeSearch || cat.toLowerCase().includes(activeSearch) || matchingSubs.length > 0 || catQuestions.length > 0;
      if (!matchesCategory) return null;

      return {
        name: cat,
        subcategories: matchingSubs.length > 0 ? matchingSubs : subs,
        questionCount: catQuestions.length,
        subCounts: Object.fromEntries(
          subs.map((sc) => [
            sc,
            allQuestions.filter((q) => q.mainCategory === cat && (q.subCategory === sc || q.subject === sc)).length,
          ])
        ),
      };
    }).filter(Boolean);
  }, [allQuestions, activeSearch]);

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
            Browse all 12 subjects and subcategories across <strong>Current Affairs</strong>, <strong>Languages &amp; Literature</strong>, <strong>Mathematics &amp; Reasoning</strong>, <strong>Science &amp; Technology</strong>, <strong>History &amp; Heritage</strong>, <strong>Geography &amp; Environment</strong>, <strong>Indian Studies &amp; Politics</strong>, <strong>Economics &amp; Finance</strong>, <strong>Engineering &amp; Applied Science</strong>, <strong>Sports &amp; Awards</strong>, <strong>International Studies</strong>, and <strong>General Knowledge</strong>.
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
              <Search size={16} /> Search Subjects &amp; Topics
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
              Show All Subjects
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 20 }}>
            {filteredCategories.map((cat) => (
              <div key={cat.name} className="quiz-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <h2 style={{ fontSize: '1.22rem', color: 'var(--text-strong)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{SUBJECT_ICONS[cat.name] || '📘'}</span>
                      <span>{cat.name}</span>
                    </h2>
                    <span className="q-pill subj">{cat.questionCount} MCQs</span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {cat.subcategories.map((sub) => (
                      <Link
                        key={sub}
                        href={`/?category=${encodeURIComponent(cat.name)}&topic=${encodeURIComponent(sub)}#quiz-arena`}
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
