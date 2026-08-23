import re

shell_path = '/home/claude/tvoy-split.html'
css_path = '/home/claude/build/output.css'
js_path = '/home/claude/build/bundle.js'
out_path = '/home/claude/tvoy-split.html'

html = open(shell_path, encoding='utf-8').read()
css = open(css_path, encoding='utf-8').read()
js = open(js_path, encoding='utf-8').read()

# Find all <script ...> ... </script> blocks, being careful about the false-positive
# literal "<script>\x3c/script>" string embedded inside the ReactDOM UMD bundle.
# We'll parse by finding each <script tag opening, then finding the matching </script>
# by searching forward for the literal closing tag, but verifying with a sanity check
# on the content.

def find_script_blocks(text):
    blocks = []
    pos = 0
    while True:
        start_tag = text.find('<script', pos)
        if start_tag == -1:
            break
        tag_end = text.find('>', start_tag)
        content_start = tag_end + 1
        close_tag = text.find('</script>', content_start)
        if close_tag == -1:
            break
        blocks.append((start_tag, tag_end, content_start, close_tag))
        pos = close_tag + len('</script>')
    return blocks

blocks = find_script_blocks(html)
print('found script blocks:', len(blocks))
for i, (st, te, cs, ce) in enumerate(blocks):
    content = html[cs:ce]
    print(i, 'tag:', html[st:te+1][:60], 'content length:', len(content), 'starts with:', repr(content[:50]))

# Find <style> ... </style>
style_start = html.find('<style')
style_tag_end = html.find('>', style_start)
style_content_start = style_tag_end + 1
style_close = html.find('</style>', style_content_start)
print('style block content length:', style_close - style_content_start)

assert len(blocks) == 3, 'expected exactly 3 script blocks, got ' + str(len(blocks))

# Third script block is the app bundle
st, te, cs, ce = blocks[2]

new_html = html[:style_content_start] + css + html[style_close:]
# recompute offsets for script block since html changed length
delta = len(css) - (style_close - style_content_start)
cs2 = cs + delta
ce2 = ce + delta
final_html = new_html[:cs2] + js + new_html[ce2:]

open(out_path, 'w', encoding='utf-8').write(final_html)
print('Wrote', out_path, 'size:', len(final_html))
