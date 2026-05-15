<?php

namespace App\Helpers;

use TCPDF;

class PdfGenerator
{
    /**
     * Generate a PDF report
     */
    public static function generate($title, $headers, $data, $summary = null)
    {
        $pdf = new TCPDF(PDF_PAGE_ORIENTATION, PDF_PAGE_UNIT, PDF_PAGE_FORMAT, true, 'UTF-8', false);
        
        // Set document information
        $pdf->SetCreator('Report System');
        $pdf->SetAuthor('Report System');
        $pdf->SetTitle($title);
        $pdf->SetSubject($title);
        
        // Set margins
        $pdf->SetMargins(15, 15, 15);
        $pdf->SetAutoPageBreak(TRUE, 15);
        
        // Add a page
        $pdf->AddPage();
        
        // Set font
        $pdf->SetFont('helvetica', 'B', 16);
        $pdf->Cell(0, 10, $title, 0, 1, 'C');
        $pdf->SetFont('helvetica', '', 10);
        $pdf->Cell(0, 5, 'Generated: ' . now()->format('Y-m-d H:i:s'), 0, 1, 'C');
        $pdf->Ln(5);
        
        // Add summary if provided
        if ($summary) {
            $pdf->SetFont('helvetica', 'B', 11);
            $pdf->Cell(0, 8, 'SUMMARY', 0, 1);
            $pdf->SetFont('helvetica', '', 10);
            
            foreach ($summary as $key => $value) {
                $pdf->Cell(80, 6, $key . ':', 0, 0);
                $pdf->Cell(0, 6, $value, 0, 1);
            }
            $pdf->Ln(5);
        }
        
        // Add table header
        $pdf->SetFont('helvetica', 'B', 10);
        $pdf->SetFillColor(200, 200, 200);
        
        $columnWidth = 190 / count($headers);
        foreach ($headers as $header) {
            $pdf->Cell($columnWidth, 7, substr($header, 0, 20), 1, 0, 'C', true);
        }
        $pdf->Ln();
        
        // Add table data
        $pdf->SetFont('helvetica', '', 9);
        $pdf->SetFillColor(255, 255, 255);
        
        foreach ($data as $row) {
            $maxHeight = 6;
            foreach ($row as $cell) {
                $pdf->MultiCell($columnWidth, $maxHeight, substr($cell, 0, 30), 1, 'L', false);
            }
            $pdf->Ln();
        }
        
        return $pdf->Output('', 'S');
    }
}
