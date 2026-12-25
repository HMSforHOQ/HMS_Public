package hms.util;

import java.io.IOException;
import java.io.StringReader;
import java.util.Enumeration;
import java.util.Set;

import javax.swing.text.MutableAttributeSet;
import javax.swing.text.html.HTML;
import javax.swing.text.html.HTMLEditorKit;
import javax.swing.text.html.parser.ParserDelegator;

/**
 * Cleans the rich text of medical notes: only basic formatting is kept. Pictures, links, forms, scripts and
 * style rules are removed, so opening a note never contacts another server.
 */
public final class HtmlNotes {
    private static final Set<HTML.Tag> KEPT = Set.of(HTML.Tag.HTML, HTML.Tag.BODY, HTML.Tag.P, HTML.Tag.DIV, HTML.Tag.BR,
            HTML.Tag.B, HTML.Tag.I, HTML.Tag.U, HTML.Tag.STRONG, HTML.Tag.EM, HTML.Tag.FONT, HTML.Tag.SPAN,
            HTML.Tag.UL, HTML.Tag.OL, HTML.Tag.LI);
    /** Everything inside these tags is dropped, text included. */
    private static final Set<HTML.Tag> DROPPED = Set.of(HTML.Tag.HEAD, HTML.Tag.SCRIPT, HTML.Tag.STYLE, HTML.Tag.TITLE);
    private static final String VALUE = "[\\w#.,'% +-]+";                          // no ( ) : / so no url(...)
    private static final String STYLE =
            "(?i)(color|font-size|font-family|font-weight|font-style|text-decoration|text-align|margin(-\\w+)?)\\s*:\\s*" + VALUE;

    private HtmlNotes() {}

    public static String escape(String text) {
        return text == null ? "" : text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }

    public static String clean(String html) {
        StringBuilder out = new StringBuilder();
        try {
            new ParserDelegator().parse(new StringReader(html), new HTMLEditorKit.ParserCallback() {
                private int dropped;

                @Override
                public void handleStartTag(HTML.Tag tag, MutableAttributeSet attributes, int pos) {
                    if (DROPPED.contains(tag)) {
                        dropped++;
                    } else if (dropped == 0 && KEPT.contains(tag)) {
                        open(tag, attributes);
                    }
                }

                @Override
                public void handleEndTag(HTML.Tag tag, int pos) {
                    if (DROPPED.contains(tag)) {
                        dropped--;
                    } else if (dropped == 0 && KEPT.contains(tag)) {
                        out.append("</").append(tag).append('>');
                    }
                }

                @Override
                public void handleSimpleTag(HTML.Tag tag, MutableAttributeSet attributes, int pos) {
                    if (dropped > 0 || !KEPT.contains(tag)) {
                        return;
                    }
                    if (attributes.getAttribute(HTML.Attribute.ENDTAG) != null) {     // the parser reports </span> this way
                        out.append("</").append(tag).append('>');
                    } else {
                        open(tag, attributes);
                    }
                }

                @Override
                public void handleText(char[] data, int pos) {
                    if (dropped == 0) {
                        out.append(escape(new String(data)));
                    }
                }

                private void open(HTML.Tag tag, MutableAttributeSet attributes) {
                    out.append('<').append(tag);
                    for (Enumeration<?> names = attributes.getAttributeNames(); names.hasMoreElements();) {
                        Object name = names.nextElement();
                        String value = String.valueOf(attributes.getAttribute(name));
                        if (name == HTML.Attribute.STYLE) {
                            StringBuilder style = new StringBuilder();
                            for (String rule : value.split(";")) {
                                if (rule.trim().matches(STYLE)) {
                                    style.append(rule.trim()).append("; ");
                                }
                            }
                            value = style.toString().trim();
                        } else if (!Set.of(HTML.Attribute.COLOR, HTML.Attribute.SIZE, HTML.Attribute.FACE, HTML.Attribute.ALIGN)
                                .contains(name) || !value.matches(VALUE)) {
                            continue;
                        }
                        out.append(' ').append(name).append("=\"").append(value).append('"');
                    }
                    out.append('>');
                }
            }, true);
        } catch (IOException ex) {
            throw new IllegalStateException("Reading text from memory cannot fail.", ex);
        }
        return out.toString();
    }
}
