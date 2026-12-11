from datetime import datetime, timezone


def calculate_answer_score(
    is_correct: bool,
    response_time_ms: int,
    time_limit_seconds: int,
    base_points: int = 100,
    max_speed_bonus: int = 50,
) -> int:
    if not is_correct:
        return 0

    limit_ms = max(1, time_limit_seconds * 1000)
    clamped_time_ms = max(0, min(response_time_ms, limit_ms))
    remaining_ratio = (limit_ms - clamped_time_ms) / limit_ms
    speed_bonus = round(max_speed_bonus * remaining_ratio)
    return int(base_points + speed_bonus)


def compute_elapsed_ms(question_started_at_iso: str) -> int:
    started = datetime.fromisoformat(question_started_at_iso.replace("Z", "+00:00"))
    now = datetime.now(timezone.utc)
    return max(0, int((now - started).total_seconds() * 1000))


def update_adaptive_difficulty(current_difficulty: str, streak: int, is_correct: bool) -> tuple[str, int]:
    tiers = ["easy", "medium", "hard"]
    idx = tiers.index(current_difficulty) if current_difficulty in tiers else 1

    if is_correct:
        new_streak = streak + 1 if streak >= 0 else 1
        if new_streak >= 2 and idx < 2:
            return tiers[idx + 1], 0
        return tiers[idx], new_streak
    else:
        new_streak = streak - 1 if streak <= 0 else -1
        if new_streak <= -2 and idx > 0:
            return tiers[idx - 1], 0
        return tiers[idx], new_streak
