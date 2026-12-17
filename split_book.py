"""Split the book PDF text into one file per chapter with BOOK PAGE markers.
Usage (from the work folder):  pdftotext -layout <book.pdf> book/full.txt && python3 -I split_book.py
Book page n is PDF page n+17 (index n+16). The book text is copyrighted: never commit book/."""
t=open('book/full.txt',errors='ignore').read().split('\f')
ch=[(1,1),(2,11),(3,33),(4,53),(5,69),(6,113),(7,151),(8,169),(9,185),(10,229)]
ends=[c[1] for c in ch[1:]]+[241]
for (n,s),e in zip(ch,ends):
    open('book/ch%02d.txt'%n,'w').write(''.join('\n\n===== BOOK PAGE %d =====\n'%bp + t[bp+16] for bp in range(s,e)))
    print(n,s,e-1)
