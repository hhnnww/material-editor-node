# Project Guidelines

## UI Icons

- All `@mui/icons-material` icons in this project **must** use the **Outlined** (line/stroke) style variant (`@mui/icons-material/<IconName>Outlined`, imported as `<IconName>OutlinedIcon`).
- Do **not** use Filled (no suffix), `Rounded`, `Sharp`, or `TwoTone` icon variants.
- Example:
  ```tsx
  import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
  ```

## UI Font Weight

- Default `font-weight` for all web UI text **must** be `normal` (`400`).
- **Forbidden**: Do **not** use `medium` (`500`) font weight anywhere in the web UI (including MUI theme `fontWeightMedium`, `sx={{ fontWeight: 500 }}`, `sx={{ fontWeight: "medium" }}`, or CSS `font-weight: 500`).
- **Allowed**: `bold` (`700`) is allowed when emphasis is needed.
- This rule applies to web UI styling (MUI theme, components, CSS) and does not restrict server-side cover/detail image generation font files.
