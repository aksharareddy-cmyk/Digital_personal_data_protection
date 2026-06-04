import fitz


def read_txt(file):
    return file.file.read().decode("utf-8")


def read_pdf(file):
    text = ""

    pdf = fitz.open(
        stream=file.file.read(),
        filetype="pdf"
    )

    for page in pdf:
        text += page.get_text()

    return text