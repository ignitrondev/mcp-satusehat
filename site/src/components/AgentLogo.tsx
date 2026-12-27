import { AGENT_LOGOS } from './agentLogos';

export type AgentLogoId = keyof typeof AGENT_LOGOS;

export function AgentLogo({ id, size = 18, className }: { id: AgentLogoId; size?: number; className?: string }) {
  const markup = AGENT_LOGOS[id];
  if (!markup) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      className={className}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
