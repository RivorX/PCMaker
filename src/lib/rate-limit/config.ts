
import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";

export const rateLimiters = {
  registerIp: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "10 m"),
    prefix: "pcmaker:ratelimit:register:ip",
  }),

  registerEmail: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 h"),
    prefix: "pcmaker:ratelimit:register:email",
  }),

  forgotPasswordIp: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "15 m"),
    prefix: "pcmaker:ratelimit:forgot-password:ip",
  }),

  forgotPasswordEmail: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 h"),
    prefix: "pcmaker:ratelimit:forgot-password:email",
  }),

  resetPasswordIp: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "15 m"),
    prefix: "pcmaker:ratelimit:reset-password:ip",
  }),

  resendActivationIp: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "15 m"),
    prefix: "pcmaker:ratelimit:resend-activation:ip",
  }),

  resendActivationEmail: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, "1 h"),
    prefix: "pcmaker:ratelimit:resend-activation:email",
  }),

  verifyActivationIp: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "15 m"),
    prefix: "pcmaker:ratelimit:verify-activation:ip",
  }),

  verifyActivationEmail: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "pcmaker:ratelimit:verify-activation:email",
  }),

  loginIp: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, "15 m"),
    prefix: "pcmaker:ratelimit:login:ip",
  }),

  loginIdentifier: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    prefix: "pcmaker:ratelimit:login:identifier",
  }),
};
