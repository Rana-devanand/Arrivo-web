"use client";

import { ConfigProvider, type ThemeConfig } from "antd";
import { useState, type ReactNode } from "react";

/** The value of a colour token from theme.css, read in the browser so that hex values stay in that one file. */
function token(name: string): string | undefined {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || undefined;
}

function themeFromCss(): ThemeConfig {
  const primary = token("--primary");
  const border = token("--border");
  return {
    token: {
      colorPrimary: primary,
      colorSuccess: token("--success"),
      colorError: token("--danger"),
      colorWarning: token("--warning"),
      colorText: token("--foreground"),
      colorTextSecondary: token("--muted-foreground"),
      colorBgBase: token("--card"),
      colorBgLayout: token("--background"),
      colorBorder: border,
      borderRadius: 12,
      fontFamily: "inherit",
      fontSize: 14,
    },
    components: {
      Button: { fontWeight: 700, controlHeight: 40, paddingInline: 20 },
      Segmented: {
        trackBg: token("--card"),
        itemSelectedBg: primary,
        itemColor: token("--foreground"),
        itemHoverColor: primary,
        itemHoverBg: token("--secondary"),
        itemSelectedColor: token("--primary-foreground"),
        trackPadding: 4,
        controlHeight: 44,
        borderRadius: 999,
        borderRadiusSM: 999,
      },
    },
  };
}

/**
 * Ant Design for the pricing area only, coloured from the site's own tokens (`theme.css`).
 * The tokens are read from the page in the browser, so no colour is repeated here.
 */
export function AntTheme({ children }: { children: ReactNode }) {
  // The provider renders no markup, so reading the page here cannot cause a hydration mismatch.
  const [theme] = useState<ThemeConfig>(() => (typeof document === "undefined" ? {} : themeFromCss()));
  return <ConfigProvider theme={theme}>{children}</ConfigProvider>;
}
