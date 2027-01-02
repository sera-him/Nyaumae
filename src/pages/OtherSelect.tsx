import { Link } from 'react-router';
import { ArrowRight, BrainCircuit, Sigma, ScanLine } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import './OtherSelect.css';

const groups = [
  {zh:'数学模型',en:'Mathematical models',icon:Sigma,items:[
    ['/math/fsiii','FSIII 排名','FSIII rankings'], ['/math/fla','PEMS-L FLA','PEMS-L FLA'],
    ['/math/height-weight','身高体重模型','Height and weight model']]},
  {zh:'认知与观察',en:'Cognition and observation',icon:BrainCircuit,items:[
    ['/nctb','NCTB 认知实验室','NCTB cognition lab'], ['/okcomputer','自我观察档案','Self-observation archive']]},
  {zh:'识别与语料',en:'Recognition and corpus',icon:ScanLine,items:[
    ['/ocr','手写识别 OCR','Handwriting recognition'], ['/codex','词频与全站搜索','Word frequency and search']]},
] as const;
export default function OtherSelect() {
  const en = useLocale() === 'en';
  return <div className="other-select-page aurora-ui">
    <div className="other-select-atmosphere" aria-hidden="true"/>
    <div className="aurora-container other-select-inner">
      <header className="other-select-hero"><p className="aurora-eyebrow">LAB / EXPERIMENTS</p><h1 className="aurora-title">{en?'Lab':'实验室'}</h1><p className="aurora-lead">{en?'Mathematics, cognitive exercises and research tools.':'探索数学模型、认知实验、识别与语料工具。'}</p></header>
      <div className="grid gap-5 md:grid-cols-2">
        {groups.map(group=><section key={group.en} className="rounded-2xl border border-white/10 bg-white/5 p-6"><h2 className="flex items-center gap-2 text-xl font-bold mb-4"><group.icon/>{en?group.en:group.zh}</h2><ul className="space-y-2">{group.items.map(([to,zh,english])=><li key={to}><Link className="flex justify-between gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10" to={to}><span>{en?english:zh}</span><ArrowRight size={16}/></Link></li>)}</ul></section>)}
      </div>
    </div>
  </div>;
}
