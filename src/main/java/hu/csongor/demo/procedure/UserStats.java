package hu.csongor.demo.procedure;

// A nem törölt fiókok számlálói (sp_user_stats).
public record UserStats(long total, long students, long teachers, long banned) {
}
