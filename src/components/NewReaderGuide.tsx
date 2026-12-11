import { ArrowRight, BookOpen, Compass, UserRound, Globe2 } from 'lucide-react';
import { Link } from 'react-router';
import { readingRoutes, siteAuthorNote } from '@/data/contentGuide';
import './NewReaderGuide.css';

const routeIcons = [BookOpen, UserRound, Globe2];

export default function NewReaderGuide() {
  return (
    <section className="portal-section portal-reading-guide" aria-labelledby="new-reader-guide-title">
      <div className="portal-section-heading portal-reading-guide-heading">
        <div>
          <p className="portal-section-kicker">START HERE / FIRST CONNECTION</p>
          <h2 id="new-reader-guide-title">第一次来，不必先读懂所有术语。</h2>
          <p>选择一种最舒服的进入方式，再沿着作品、人物与设定之间的关联继续阅读。</p>
        </div>
        <Compass aria-hidden="true" />
      </div>

      <div className="portal-reading-route-grid">
        {readingRoutes.map((route, routeIndex) => {
          const Icon = routeIcons[routeIndex] ?? BookOpen;
          return (
            <article className="portal-reading-route" key={route.id}>
              <div className="portal-reading-route-title">
                <span><Icon aria-hidden="true" /></span>
                <div>
                  <p>{route.eyebrow}</p>
                  <h3>{route.title}</h3>
                </div>
              </div>
              <p className="portal-reading-route-description">{route.description}</p>
              <ol>
                {route.steps.map((step, stepIndex) => (
                  <li key={step.href}>
                    <Link to={step.href}>
                      <span className="portal-reading-step-number">{String(stepIndex + 1).padStart(2, '0')}</span>
                      <span>
                        <strong>{step.title}</strong>
                        <small>{step.description}</small>
                      </span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ol>
            </article>
          );
        })}
      </div>

      <div className="portal-reading-guide-footer">
        <p>{siteAuthorNote} 想读长篇时，可另留一段完整时间进入《大人国的小女孩》。</p>
        <Link to="/stories">浏览全部故事 <ArrowRight aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
