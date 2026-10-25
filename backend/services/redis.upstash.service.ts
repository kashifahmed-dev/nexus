import { Redis } from "@upstash/redis";
const redis = new Redis({
  url: "https://moving-newt-238339.upstash.io",
  token: "gQAAAAAAA6MDAAIgcDIzYjQyZjYyOTg2OTU0ZGIzYjlkODUyYWQ2NzVhYTk5MA",
});

export default redis;
