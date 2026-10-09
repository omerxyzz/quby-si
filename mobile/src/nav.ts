export interface ScreenNav {
  navigate: (name: string) => void;
  replace?: (name: string) => void;
  goBack?: () => void;
}
