/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />
declare module "*.css";
declare module "*.png" {
  const content: string;
  export default content;
}
declare module "*.svg" {
  const content: string;
  export default content;
}
declare module "*.ico" {
  const content: string;
  export default content;
}
