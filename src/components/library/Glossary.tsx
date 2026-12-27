import { GLOSSARY } from '../../content/glossary';
import { useT } from '../../i18n/useT';

export function Glossary() {
  const { tc } = useT();
  return GLOSSARY.map((section) => (
    <section key={section.id}>
      <h2 className="section-title mb-2">{tc('glossary', section.id, 'title', section.title)}</h2>
      <dl className="terms">
        {section.entries.map((e) => (
          <div key={e.id}>
            <dt className="card-title">{tc('glossary', e.id, 'term', e.term)}</dt>
            <dd className="card-text">{tc('glossary', e.id, 'desc', e.desc)}</dd>
          </div>
        ))}
      </dl>
    </section>
  ));
}
