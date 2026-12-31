import { Link, useLocation } from 'react-router';
import { navigationGroupFor, getCanonicalInfo } from '@/lib/routeManifest';
import { useLocale } from '@/hooks/useLocale';
import { L } from '@/lib/translations/manual';

export default function InformationBreadcrumbs() {
  const { pathname } = useLocation();
  const en = useLocale() === 'en';
  const group = navigationGroupFor(pathname);
  if (!group || pathname === (group.landing ?? group.root)) return null;
  const canonical = getCanonicalInfo(pathname);
  return <nav className="ia-breadcrumbs" aria-label={en ? 'Breadcrumb' : '当前位置'}><Link to="/">{en ? 'Home' : '首页'}</Link><span aria-hidden="true">/</span><Link to={group.landing ?? group.root}>{en ? group.labelEn : group.label}</Link>{canonical?.label && <><span aria-hidden="true">/</span><span aria-current="page">{L(canonical.label)}</span></>}</nav>;
}
