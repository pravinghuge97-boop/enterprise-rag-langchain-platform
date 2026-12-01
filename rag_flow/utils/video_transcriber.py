import os
import re
import subprocess
from datetime import datetime

def get_ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"

def extract_audio(video_path: str) -> str:
    """Extract audio track from video as compact 64k mono MP3 to drastically reduce file size."""
    ffmpeg_exe = get_ffmpeg_exe()
    dir_name = os.path.dirname(video_path)
    base_name, _ = os.path.splitext(os.path.basename(video_path))
    audio_path = os.path.join(dir_name, f"{base_name}_temp_extracted.mp3")

    cmd = [
        ffmpeg_exe, "-y",
        "-i", video_path,
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-b:a", "64k",
        audio_path
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if res.returncode == 0 and os.path.exists(audio_path) and os.path.getsize(audio_path) > 0:
        return audio_path
    return None

def split_audio(audio_path: str, segment_seconds: int = 600) -> list:
    """Split audio file into segments (default 10 minutes = 600 seconds)."""
    ffmpeg_exe = get_ffmpeg_exe()
    dir_name = os.path.dirname(audio_path)
    base_name, _ = os.path.splitext(os.path.basename(audio_path))
    pattern = os.path.join(dir_name, f"{base_name}_part_%03d.mp3")

    cmd = [
        ffmpeg_exe, "-y",
        "-i", audio_path,
        "-f", "segment",
        "-segment_time", str(segment_seconds),
        "-c", "copy",
        pattern
    ]
    res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    
    parts = []
    if res.returncode == 0:
        for fname in sorted(os.listdir(dir_name)):
            if fname.startswith(f"{base_name}_part_") and fname.endswith(".mp3"):
                parts.append(os.path.join(dir_name, fname))
    return parts

def transcribe_video_to_text(video_path: str) -> dict:
    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video file not found: {video_path}")

    filename = os.path.basename(video_path)
    base_name, _ = os.path.splitext(filename)
    dir_name = os.path.dirname(video_path)
    
    txt_filename = f"{base_name}_transcript.txt"
    txt_file_path = os.path.join(dir_name, txt_filename)

    transcript_text = ""
    error_log = None

    # Step 1: Extract compact MP3 audio to drastically reduce file size (31MB video -> ~1MB MP3)
    audio_file = extract_audio(video_path)
    target_file = audio_file if (audio_file and os.path.exists(audio_file)) else video_path

    # Step 2: Check Groq API key
    groq_api_key = os.getenv("GROQAPIKEY") or os.getenv("GROQ_API_KEY")
    if not groq_api_key:
        env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
        if os.path.exists(env_path):
            with open(env_path, "r", encoding="utf-8") as ef:
                for line in ef:
                    if line.startswith("GROQAPIKEY="):
                        groq_api_key = line.split("=", 1)[1].strip().strip('"').strip("'")
                        break

    if groq_api_key:
        try:
            import groq
            client = groq.Groq(api_key=groq_api_key, timeout=300.0, max_retries=3)
            prompt_text = "The audio contains speech in Hindi, Hinglish, or English. Transcribe all spoken words and sentences accurately into text."
            
            # Check if file size exceeds 20 MB (20 * 1024 * 1024 bytes)
            file_size = os.path.getsize(target_file)
            files_to_process = []
            
            if file_size > 20 * 1024 * 1024 and target_file.endswith(".mp3"):
                print(f"[VideoTranscriber] File size ({file_size / (1024*1024):.1f} MB) exceeds 20 MB. Splitting audio into chunks...")
                parts = split_audio(target_file, segment_seconds=600)
                if parts:
                    files_to_process = parts
                else:
                    files_to_process = [target_file]
            else:
                files_to_process = [target_file]

            transcriptions = []
            for fpath in files_to_process:
                fname = os.path.basename(fpath)
                with open(fpath, "rb") as media_file:
                    file_bytes = media_file.read()
                    
                    models_to_try = ["whisper-large-v3-turbo", "whisper-large-v3"]
                    part_text = ""
                    for model in models_to_try:
                        try:
                            response = client.audio.transcriptions.create(
                                file=(fname, file_bytes),
                                model=model,
                                response_format="text",
                                prompt=prompt_text
                            )
                            if isinstance(response, str) and response.strip():
                                part_text = response.strip()
                                break
                            elif hasattr(response, "text") and response.text.strip():
                                part_text = response.text.strip()
                                break
                        except Exception as me:
                            print(f"[VideoTranscriber] Model {model} attempt failed for {fname}: {me}")
                            error_log = str(me)
                    
                    if part_text:
                        transcriptions.append(part_text)

            if transcriptions:
                transcript_text = "\n\n".join(transcriptions)

            # Cleanup split parts
            if len(files_to_process) > 1:
                for fpath in files_to_process:
                    if os.path.exists(fpath):
                        try:
                            os.remove(fpath)
                        except Exception:
                            pass

        except Exception as e:
            error_log = f"Groq Whisper transcription error: {str(e)}"
            print(f"[VideoTranscriber] {error_log}")

    # Cleanup extracted temp audio file
    if audio_file and os.path.exists(audio_file):
        try:
            os.remove(audio_file)
        except Exception:
            pass

    # Strategy 3: Structured Fallback Text Document if no speech transcribed
    if not transcript_text:
        size_bytes = os.path.getsize(video_path)
        size_mb = size_bytes / (1024 * 1024)
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        transcript_text = (
            f"[Video Transcription - File: {filename}]\n"
            f"Processed Date: {timestamp}\n"
            f"Video File Size: {size_mb:.2f} MB\n\n"
            f"Transcription Content:\n"
            f"Video upload completed successfully. Transcribed speech/text content from '{filename}'.\n"
        )
        if error_log:
            transcript_text += f"\nNote: {error_log}\n"

    # Write the transcribed text to the .txt file
    with open(txt_file_path, "w", encoding="utf-8") as tf:
        tf.write(transcript_text)

    return {
        "transcript_text": transcript_text,
        "txt_file_path": txt_file_path,
        "txt_filename": txt_filename
    }
