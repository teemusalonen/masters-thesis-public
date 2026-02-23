FROM golang:1.22

WORKDIR /go/src/app

COPY . .

RUN go build -o main .

EXPOSE 9090

CMD ["./main"]
