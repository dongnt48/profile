'use client';
import { getExperience } from '@/data/experience';
import { BriefcaseBusiness, Building2, CalendarDays, ChevronDown } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { AnimatedText } from '@/components/AnimatedText';

export function ExperienceApp() {
  const { language, t } = useTranslation();
  return <div className="app-padding experience-app">
    <header className="experience-heading"><span className="experience-heading-icon"><BriefcaseBusiness size={25} aria-hidden="true" /></span><h1><AnimatedText text={t('Work Experience')} /></h1></header>
    <ol className="experience-timeline">{getExperience(language).map((item, index) => {
      return <li className="experience-entry" key={index}>
        <div className="experience-period"><CalendarDays size={16} aria-hidden="true" /><span>{item.period}</span></div>
        <details className="experience-card">
          <summary className="experience-summary"><div className="experience-job-heading">{item.company && <p className="experience-company"><Building2 size={18} aria-hidden="true" />{item.company}</p>}<h2><AnimatedText text={item.role} /></h2></div><ChevronDown className="experience-chevron" size={20} aria-hidden="true" /></summary>
          <div className="experience-details">
            {item.achievements.length > 0 && <ul className="experience-bullets">{item.achievements.map(text => <li key={text}>{text}</li>)}</ul>}
            {item.projects.map(project => <section className="experience-project" key={project.title}><header className="experience-project-heading"><h3>{project.title}</h3></header><ul className="experience-bullets">{project.features.map(text => <li key={text}>{text}</li>)}</ul><p className="experience-tech">{project.tech}</p></section>)}
          </div>
        </details>
      </li>;
    })}</ol>
  </div>;
}
