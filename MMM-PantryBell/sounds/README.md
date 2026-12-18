# Sounds

No sound files are included.  The original build used commercial recordings the family bought, which can't be shared.

Put your own `.wav` files here and name them in the `sound` field of each alarm.  `aplay` plays WAV; convert other formats first, for example:

```
ffmpeg -i input.m4a -t 60 -af "afade=t=out:st=57:d=3,loudnorm=I=-18" -ac 1 -ar 44100 clip.wav
```

To add a spoken line on a Mac: `say -v Kate -o line.aiff "The pantry is now closed."`, then join it to the end of a clip with ffmpeg.
