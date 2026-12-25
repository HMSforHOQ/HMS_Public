package hms.util;

import java.awt.Image;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;

import javax.imageio.ImageIO;
import javax.sound.sampled.AudioInputStream;
import javax.sound.sampled.AudioSystem;
import javax.sound.sampled.Clip;
import javax.sound.sampled.LineUnavailableException;
import javax.sound.sampled.UnsupportedAudioFileException;
import javax.swing.ImageIcon;

import hms.exception.ValidationException;

/** Rich content: images (X-ray, scans) and audio notes stored as BLOBs. */
public final class MediaUtils {
    public static final long MAX_BYTES = 10L * 1024 * 1024;     // matches MEDIUMBLOB comfortably
    private static Clip currentClip;

    private MediaUtils() {}

    /** A file type that may be attached. The kind decides how it is shown. */
    public enum Type {
        PNG("Image", "image/png", "png"), JPEG("Image", "image/jpeg", "jpg", "jpeg"), GIF("Image", "image/gif", "gif"),
        BMP("Image", "image/bmp", "bmp"), WAV("Audio", "audio/wav", "wav"), AIFF("Audio", "audio/aiff", "aif", "aiff"),
        AU("Audio", "audio/basic", "au"), PDF("Document", "application/pdf", "pdf");

        public final String kind;
        public final String mime;
        public final List<String> extensions;

        Type(String kind, String mime, String... extensions) {
            this.kind = kind;
            this.mime = mime;
            this.extensions = List.of(extensions);
        }
    }

    /** Reads a file that may be attached: 10 MB at most, of an allowed type, and with the content its name promises. */
    public static byte[] readAttachment(File file) throws IOException, ValidationException {
        if (file.length() > MAX_BYTES) {
            throw new ValidationException("File", "Attachments must be 10 MB or smaller.");
        }
        byte[] data = Files.readAllBytes(file.toPath());
        String name = file.getName().toLowerCase(java.util.Locale.ROOT);
        Type type = typeOf(data);
        if (type == null || !type.extensions.contains(name.substring(name.lastIndexOf('.') + 1))) {
            throw new ValidationException("File", file.getName() + " is not a picture (PNG, JPG, GIF, BMP), "
                    + "a sound (WAV, AIFF, AU) or a PDF.");
        }
        return data;
    }

    /** The type according to the first bytes of the content, or null. A file name can say anything. */
    public static Type typeOf(byte[] data) {
        String start = new String(data, 0, Math.min(12, data.length), StandardCharsets.ISO_8859_1);
        if (start.startsWith("\u0089PNG\r\n")) return Type.PNG;
        if (start.startsWith("\u00FF\u00D8\u00FF")) return Type.JPEG;
        if (start.startsWith("GIF8")) return Type.GIF;
        if (start.startsWith("BM")) return Type.BMP;
        if (start.startsWith("RIFF") && start.startsWith("WAVE", 8)) return Type.WAV;
        if (start.startsWith("FORM") && start.startsWith("AIF", 8)) return Type.AIFF;
        if (start.startsWith(".snd")) return Type.AU;
        if (start.startsWith("%PDF-")) return Type.PDF;
        return null;
    }

    /** Returns an icon that fits inside maxW x maxH, keeping the aspect ratio. */
    public static ImageIcon scaledIcon(byte[] data, int maxW, int maxH) throws IOException {
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(data));
        if (image == null) {
            throw new IOException("This file is not a supported image.");
        }
        return scaledIcon(image, maxW, maxH);
    }

    public static ImageIcon scaledIcon(Image image, int maxW, int maxH) {
        int w = image.getWidth(null);
        int h = image.getHeight(null);
        double scale = Math.min(1.0, Math.min((double) maxW / w, (double) maxH / h));
        return new ImageIcon(image.getScaledInstance(Math.max(1, (int) (w * scale)),
                Math.max(1, (int) (h * scale)), Image.SCALE_SMOOTH));
    }

    /** Plays a WAV/AIFF/AU clip; a new call stops the previous one. */
    public static synchronized void play(byte[] data) throws IOException {
        stop();
        try (AudioInputStream audio = AudioSystem.getAudioInputStream(new ByteArrayInputStream(data))) {
            Clip clip = AudioSystem.getClip();
            clip.open(audio);
            clip.start();
            currentClip = clip;
        } catch (UnsupportedAudioFileException ex) {
            throw new IOException("Only WAV, AIFF and AU audio can be played.", ex);
        } catch (LineUnavailableException ex) {
            throw new IOException("No audio output device is available.", ex);
        }
    }

    public static synchronized void stop() {
        if (currentClip != null) {
            currentClip.stop();
            currentClip.close();
            currentClip = null;
        }
    }
}
