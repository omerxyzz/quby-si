import { Platform } from "react-native";

/** Marka renkleri — web tarafındaki tokens ile aynı aile. */
export const theme = {
  brand: "#7567F8",
  brandDark: "#5A4BD1",
  canvas: "#F8F9FC",
  surface: "#FFFFFF",
  surface2: "#EEF0F6",
  ink: "#202333",
  inkSoft: "#7B8194",
  line: "#E5E8F0",
  success: "#3BB273",
  successSoft: "#E3F5EC",
  coral: "#E86A6A",
  coralSoft: "#FBEAEA",
  yellowSoft: "#FDF3DC",
  yellowInk: "#8A6D1D",
  radius: 16,
  font: Platform.select({ ios: "System", default: "sans-serif" }),
};
