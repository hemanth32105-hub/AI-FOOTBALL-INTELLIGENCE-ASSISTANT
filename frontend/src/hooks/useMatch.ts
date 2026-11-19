import { useMatchContext } from '../context/matchContextBase';
import type { MatchContextType } from '../context/matchContextBase';

/**
 * Custom hook to access the centralized MatchContext.
 * Guarantees single source of truth across all application sections.
 */
export const useMatch = (): MatchContextType => {
  return useMatchContext();
};

export default useMatch;
