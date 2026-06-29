#!/usr/bin/env python3
"""
StoryMirror CLI - Command-line interface for story analysis
"""

import argparse
import json
import sys
import subprocess
import requests
import os
from pathlib import Path

DEFAULT_BASE_URL = "http://127.0.0.1:8000"


def check_health(base_url: str) -> bool:
    try:
        response = requests.get(f"{base_url}/health", timeout=5)
        data = response.json()
        return data.get("status") == "ok"
    except requests.exceptions.RequestException:
        return False


def analyze_story(base_url: str, story_text: str) -> dict:
    response = requests.post(
        f"{base_url}/analyze",
        json={"story_text": story_text},
        timeout=120
    )
    response.raise_for_status()
    return response.json()


def generate_tts(base_url: str, story_text: str, language: str = "en") -> dict:
    response = requests.post(
        f"{base_url}/tts",
        json={"story_text": story_text, "language": language},
        timeout=120
    )
    response.raise_for_status()
    return response.json()


def get_metrics(base_url: str) -> dict:
    response = requests.get(f"{base_url}/metrics", timeout=5)
    response.raise_for_status()
    return response.json()


def print_feedback(feedback: dict):
    print("\n" + "=" * 60)
    print("STORYMIRROR ANALYSIS")
    print("=" * 60)

    print(f"\n[OVERALL IMPRESSION]\n{feedback.get('overall_impression', 'N/A')}")
    print(f"\n[SUMMARY]\n{feedback.get('summary', 'N/A')}")
    print(f"\n[CONFIDENCE] {feedback.get('confidence_overall', 0):.2f}")

    if feedback.get("confusing_sections"):
        print("\n--- CONFUSING SECTIONS ---")
        for item in feedback["confusing_sections"]:
            print(f"\n  Text: \"{item['text']}\"")
            print(f"  Reason: {item['reason']}")

    if feedback.get("slow_sections"):
        print("\n--- SLOW SECTIONS ---")
        for item in feedback["slow_sections"]:
            print(f"\n  Paragraph: {item['paragraph']}")
            print(f"  Reason: {item['reason']}")

    if feedback.get("emotional_peaks"):
        print("\n--- EMOTIONAL PEAKS ---")
        for item in feedback["emotional_peaks"]:
            print(f"\n  Paragraph: {item['paragraph']}")
            print(f"  Emotion: {item['emotion']}")
            print(f"  Reason: {item['reason']}")

    if feedback.get("repetitive_lines"):
        print("\n--- REPETITIVE LINES ---")
        for item in feedback["repetitive_lines"]:
            print(f"\n  Text: \"{item['text']}\"")
            print(f"  Reason: {item['reason']}")

    if feedback.get("strong_lines"):
        print("\n--- STRONG LINES ---")
        for item in feedback["strong_lines"]:
            print(f"\n  Text: \"{item['text']}\"")
            print(f"  Reason: {item['reason']}")

    if feedback.get("suggested_fixes"):
        print("\n--- SUGGESTED FIXES ---")
        for item in feedback["suggested_fixes"]:
            print(f"\n  Original: \"{item['original']}\"")
            print(f"  Suggestion: \"{item['suggestion']}\"")
            print(f"  Reason: {item['reason']}")

    print("\n" + "=" * 60)


def play_audio(audio_file: str):
    try:
        subprocess.run(["afplay", audio_file], check=True, capture_output=True)
    except FileNotFoundError:
        print("  Note: 'afplay' not found. Audio file saved but not played.")
    except subprocess.CalledProcessError:
        print("  Note: Could not play audio file.")
    except Exception as e:
        print(f"  Note: Audio playback error: {e}")


def print_tts_result(result: dict, play: bool = True):
    print("\n" + "=" * 60)
    print("TTS GENERATION")
    print("=" * 60)
    print(f"\n  Status: {result.get('status', 'N/A')}")
    print(f"  Engine: {result.get('tts_engine', 'N/A')}")
    print(f"  Duration: {result.get('duration_seconds', 0):.2f}s")
    if result.get("audio_file"):
        print(f"  File: {result['audio_file']}")
        if play and result.get("status") == "generated":
            print("\n  Playing audio...")
            play_audio(result["audio_file"])
    print("\n" + "=" * 60)


def print_metrics(metrics: dict):
    print("\n" + "=" * 60)
    print("SYSTEM METRICS")
    print("=" * 60)
    print(f"\n  Inference Time: {metrics.get('last_inference_time_seconds', 0):.2f}s")
    print(f"  TTS Time: {metrics.get('last_tts_time_seconds', 0):.2f}s")
    print(f"  CPU Usage: {metrics.get('cpu_usage_percent', 0):.1f}%")
    print(f"  Memory Usage: {metrics.get('memory_usage_mb', 0):.1f} MB")
    print(f"  Model: {metrics.get('model', 'N/A')}")
    print(f"  Runtime: {metrics.get('runtime', 'N/A')}")
    print(f"  Offline Mode: {metrics.get('offline_mode', False)}")
    print(f"  CPU Only: {metrics.get('cpu_only', False)}")
    print("\n" + "=" * 60)


def read_story_from_file(file_path: str) -> str:
    path = Path(file_path)
    if not path.exists():
        print(f"Error: File '{file_path}' not found")
        sys.exit(1)
    return path.read_text(encoding="utf-8")


def read_story_from_stdin() -> str:
    print("Enter your story (press Ctrl+D when finished):")
    try:
        return sys.stdin.read()
    except KeyboardInterrupt:
        print("\nCancelled.")
        sys.exit(0)


def main():
    parser = argparse.ArgumentParser(
        description="StoryMirror CLI - Offline story analysis engine",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  storymirror analyze "Your story text here"
  storymirror analyze --file story.txt
  storymirror tts "Your story text here"
  storymirror tts --lang hi "नमस्ते, यह एक कहानी है"
  storymirror tts --lang te "నమస్కారం, ఇది ఒక కథ"
  storymirror tts --no-play "Your story text here"
  storymirror metrics
  storymirror health
  storymirror demo
        """
    )

    parser.add_argument(
        "--url", "-u",
        default=DEFAULT_BASE_URL,
        help=f"Backend URL (default: {DEFAULT_BASE_URL})"
    )

    subparsers = parser.add_subparsers(dest="command", help="Command to run")

    analyze_parser = subparsers.add_parser("analyze", help="Analyze a story")
    analyze_parser.add_argument("story", nargs="?", help="Story text to analyze")
    analyze_parser.add_argument("--file", "-f", help="Read story from file")

    tts_parser = subparsers.add_parser("tts", help="Generate text-to-speech and play it")
    tts_parser.add_argument("story", nargs="?", help="Story text for TTS")
    tts_parser.add_argument("--file", "-f", help="Read story from file")
    tts_parser.add_argument("--lang", "-l", default="en", choices=["en", "hi", "te"], help="Language: en=English, hi=Hindi, te=Telugu (default: en)")
    tts_parser.add_argument("--no-play", action="store_true", help="Don't play audio automatically")

    subparsers.add_parser("metrics", help="Get system metrics")
    subparsers.add_parser("health", help="Check backend health")
    subparsers.add_parser("demo", help="Run demo story")

    args = parser.parse_args()

    if not args.command:
        parser.print_help()
        sys.exit(0)

    if not check_health(args.url):
        print(f"Error: Backend not reachable at {args.url}")
        print("Start the backend with: uvicorn backend.main:app --reload")
        sys.exit(1)

    if args.command == "health":
        print("Backend is healthy and running.")
        sys.exit(0)

    elif args.command == "analyze":
        if args.file:
            story_text = read_story_from_file(args.file)
        elif args.story:
            story_text = args.story
        else:
            story_text = read_story_from_stdin()

        if not story_text.strip():
            print("Error: Story text cannot be empty")
            sys.exit(1)

        print("Analyzing story...")
        feedback = analyze_story(args.url, story_text)
        print_feedback(feedback)

    elif args.command == "tts":
        if args.file:
            story_text = read_story_from_file(args.file)
        elif args.story:
            story_text = args.story
        else:
            story_text = read_story_from_stdin()

        if not story_text.strip():
            print("Error: Story text cannot be empty")
            sys.exit(1)

        print(f"Generating narration ({args.lang})...")
        result = generate_tts(args.url, story_text, language=args.lang)
        print_tts_result(result, play=not args.no_play)

    elif args.command == "metrics":
        metrics = get_metrics(args.url)
        print_metrics(metrics)

    elif args.command == "demo":
        demo_story = """The old lighthouse keeper climbed the winding stairs for the last time. 
His hands trembled as he touched the brass railing, worn smooth by forty years of faithful service. 
Outside, the storm raged against the cliffs, but inside, everything was quiet except the rhythmic 
pulse of the light above. He had watched countless ships pass by, some waving, some lost in thought, 
some never to return. Tonight, the light would shine for the last time before the automated system 
took over. A single tear rolled down his weathered cheek as he whispered goodbye to the only home 
he had ever known."""

        print("Running demo analysis...")
        feedback = analyze_story(args.url, demo_story)
        print_feedback(feedback)

        print("\nGenerating demo narration...")
        result = generate_tts(args.url, demo_story)
        print_tts_result(result, play=True)

        print("\nFetching system metrics...")
        metrics = get_metrics(args.url)
        print_metrics(metrics)


if __name__ == "__main__":
    main()
